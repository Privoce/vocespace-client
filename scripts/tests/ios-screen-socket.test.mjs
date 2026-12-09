import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Exercise the actual dependency's Objective-C socket implementation, not a JS cleanup mock.
test('iOS screen socket can close before broadcast connects and be reopened repeatedly', {
  skip: process.platform !== 'darwin',
}, async () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const source = path.join(root, 'apps/mobile/node_modules/@livekit/react-native-webrtc/ios/RCTWebRTC');
  const directory = await mkdtemp('/tmp/vs-screen-');
  try {
    const harness = path.join(directory, 'main.m');
    const executable = path.join(directory, 'socket-test');
    await writeFile(harness, `
#import <Foundation/Foundation.h>
#import "SocketConnection.h"
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>
int main(int argc, char **argv) {
  @autoreleasepool {
    NSString *path = [NSString stringWithUTF8String:argv[1]];
    NSObject *delegate = [NSObject new];
    for (int attempt = 0; attempt < 20; attempt++) {
      SocketConnection *connection = [[SocketConnection alloc] initWithFilePath:path];
      if (!connection) return 2;
      [connection openWithStreamDelegate:(id<NSStreamDelegate>)delegate];
      // User dismisses ReplayKit: no extension, no accepted socket, no started network thread.
      [connection close];
    }
    SocketConnection *connection = [[SocketConnection alloc] initWithFilePath:path];
    [connection openWithStreamDelegate:(id<NSStreamDelegate>)delegate];
    int peer = socket(AF_UNIX, SOCK_STREAM, 0);
    struct sockaddr_un addr = {0}; addr.sun_family = AF_UNIX;
    strncpy(addr.sun_path, path.UTF8String, sizeof(addr.sun_path) - 1);
    if (connect(peer, (struct sockaddr *)&addr, sizeof(addr)) != 0) return 3;
    usleep(100000);
    [connection close];
    close(peer);
  }
  return 0;
}
`);
    const compiled = spawnSync('xcrun', ['clang', '-fobjc-arc', '-fblocks', '-framework', 'Foundation',
      '-I', source, path.join(source, 'SocketConnection.m'), harness, '-o', executable],
    { encoding: 'utf8', timeout: 30_000 });
    assert.equal(compiled.status, 0, compiled.stderr || compiled.error?.message);
    const result = spawnSync(executable, [path.join(directory, 'capture.sock')],
      { encoding: 'utf8', timeout: 5_000 });
    assert.equal(result.status, 0, `Screen socket cleanup stalled: ${result.error?.message || result.stderr}`);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
