Pod::Spec.new do |s|
  s.name = 'VoceSpaceMeeting'
  s.version = '1.0.0'
  s.summary = 'VoceSpace meeting lifecycle and broadcast confirmation'
  s.description = s.summary
  s.license = { :type => 'Apache-2.0' }
  s.author = 'Privoce'
  s.homepage = 'https://github.com/Privoce/vocespace-client'
  s.source = { :git => 'https://github.com/Privoce/vocespace-client.git' }
  s.platforms = { :ios => '15.1' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
