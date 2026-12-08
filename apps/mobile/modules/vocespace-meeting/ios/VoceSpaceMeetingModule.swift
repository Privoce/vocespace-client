import ExpoModulesCore
import UIKit

public class VoceSpaceMeetingModule: Module {
  private var observing = false
  private var activeObserver: NSObjectProtocol?
  private var inactiveObserver: NSObjectProtocol?
  private var timeout: DispatchWorkItem?
  private var pending: Promise?
  private var result: Bool?
  private var sawInactive = false
  private var broadcastRunning = false
  private var generation = 0

  public func definition() -> ModuleDefinition {
    Name("VoceSpaceMeeting")
    AsyncFunction("startAudio") { (_: Bool, _: String, _: String) in }
    AsyncFunction("stopAudio") { }
    AsyncFunction("prepareScreenBroadcast") { self.prepare() }.runOnQueue(.main)
    AsyncFunction("waitForScreenBroadcast") { (promise: Promise) in
      if let result = self.result { promise.resolve(result) }
      else { self.pending = promise }
    }.runOnQueue(.main)
    AsyncFunction("cancelScreenBroadcast") { self.finish(false) }.runOnQueue(.main)
    OnDestroy { DispatchQueue.main.async { self.finish(false) } }
  }

  private func prepare() {
    finish(false)
    generation += 1
    let current = generation
    result = nil
    sawInactive = false
    broadcastRunning = false
    // Only a first video sample from the ReplayKit extension confirms capture.
    // getDisplayMedia on iOS merely creates a socket listener and is not consent.
    observing = true
    for name in ["VoceSpace_BroadcastFrame", "iOS_BroadcastStarted", "iOS_BroadcastStopped"] {
      CFNotificationCenterAddObserver(
        CFNotificationCenterGetDarwinNotifyCenter(),
        Unmanaged.passUnretained(self).toOpaque(),
        { _, observer, name, _, _ in
          guard let observer else { return }
          let owner = Unmanaged<VoceSpaceMeetingModule>.fromOpaque(observer).takeUnretainedValue()
          let version = owner.generation
          let event = name?.rawValue as String?
          DispatchQueue.main.async {
            guard owner.generation == version && owner.result == nil else { return }
            if event == "iOS_BroadcastStarted" { owner.broadcastRunning = true }
            else { owner.finish(event == "VoceSpace_BroadcastFrame") }
          }
        },
        name as CFString, nil, .deliverImmediately
      )
    }
    inactiveObserver = NotificationCenter.default.addObserver(
      forName: UIApplication.willResignActiveNotification, object: nil, queue: .main
    ) { [weak self] _ in self?.sawInactive = true }
    activeObserver = NotificationCenter.default.addObserver(
      forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
    ) { [weak self] _ in
      guard let self, self.sawInactive else { return }
      DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
        guard let self, self.generation == current, self.result == nil, !self.broadcastRunning else { return }
        self.finish(false)
      }
    }
    let timeout = DispatchWorkItem { [weak self] in
      guard let self, self.generation == current else { return }
      self.finish(false)
    }
    self.timeout = timeout
    DispatchQueue.main.asyncAfter(deadline: .now() + 60, execute: timeout)
  }

  private func finish(_ started: Bool) {
    if observing {
      CFNotificationCenterRemoveEveryObserver(
        CFNotificationCenterGetDarwinNotifyCenter(), Unmanaged.passUnretained(self).toOpaque()
      )
      observing = false
    }
    if let activeObserver { NotificationCenter.default.removeObserver(activeObserver) }
    if let inactiveObserver { NotificationCenter.default.removeObserver(inactiveObserver) }
    activeObserver = nil
    inactiveObserver = nil
    timeout?.cancel()
    timeout = nil
    result = started
    pending?.resolve(started)
    pending = nil
  }
}
