// The iPhone/iPad app must start with our own web view (MainViewController), which registers the StoreKit
// plugin: started with Capacitor's plain one, the unlock card says '"StoreKit" plugin is not implemented on ios'.
import { describe, it, expect } from 'vitest';
import fs from 'fs';

const read = (f: string) => fs.readFileSync('ios/App/App/' + f, 'utf8');

describe('iOS app plugins', () => {
  it('starts with MainViewController, which registers StoreKit', () => {
    expect(read('SceneDelegate.swift')).toMatch(/rootViewController\s*=\s*MainViewController\(\)/);
    expect(read('SceneDelegate.swift')).not.toMatch(/=\s*CAPBridgeViewController\(\)/);
    expect(read('MainViewController.swift')).toMatch(/registerPluginInstance\(StoreKitPlugin\(\)\)/);
    expect(read('StoreKitPlugin.swift')).toMatch(/jsName = "StoreKit"/);
  });
});
