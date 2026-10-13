import {describe, it, expect} from '@jest/globals';
import {BRAND_KEY, brandAssets, brandConfig} from '../src/brands';
import selorg from '../src/brands/selorg';
import sodakku from '../src/brands/sodakku';
import {colors} from '../src/theme/colors';
import {environment, partnerApiProblems} from '../src/config/environment';

describe('active brand', () => {
  it('defaults to selorg with the logo-tile splash', () => {
    expect(BRAND_KEY).toBe('selorg');
    expect(brandAssets.splash).toBeUndefined();
    expect(brandConfig.appName).toBe('Selorg Rider');
  });

  it('keeps the original Selorg colours', () => {
    expect(colors.primary).toBe('#237227');
    expect(colors.primaryDark).toBe('#1B5A1F');
    expect(colors.primaryText).toBe('#237227');
    expect(colors.onPrimary).toBe('#FFFFFF');
    expect(colors.heroStart).toBe('#237227');
    expect(colors.heroEnd).toBe('#1B5A1F');
    expect(colors.primaryTint).toBe('rgba(35,114,39,0.10)');
    expect(colors.primaryTint16).toBe('rgba(35,114,39,.16)');
    expect(colors.primaryTint22).toBe('rgba(35,114,39,0.22)');
    expect(colors.primaryTint25).toBe('rgba(35,114,39,.25)');
    expect(colors.primaryTint30).toBe('rgba(35,114,39,.3)');
    expect(colors.primaryBorder).toBe('rgba(35,114,39,0.18)');
  });

  it('keeps the original Selorg support contacts', () => {
    expect(environment.supportPhone).toBe('+91 9444183378');
    expect(environment.supportEmail).toBe('selorginfo@gmail.com');
  });
});

describe('brand registry', () => {
  it('selorg uses the existing logo and no splash artwork', () => {
    expect(selorg.assets.logo).toBeDefined();
    expect(selorg.assets.splash).toBeUndefined();
  });

  it('sodakku uses #F3E008, its logo as a full-screen splash, and its support contacts', () => {
    expect(sodakku.colors.primary).toBe('#F3E008');
    expect(sodakku.colors.onPrimary).not.toBe('#FFFFFF');
    expect(sodakku.colors.primaryText).not.toBe(sodakku.colors.primary);
    expect(sodakku.assets.splash).toBeDefined();
    expect(sodakku.assets.splashBackground).toMatch(/^#[0-9A-F]{6}$/);
    expect(sodakku.config.appName).toBe('Sodakku Rider');
    expect(sodakku.config.supportEmail).toBe('admin@sodakku.com');
    expect(sodakku.config.supportPhone.replace(/\D/g, '')).toBe('919498050649');
  });
});

describe('partner API host guard', () => {
  it('never applies to Selorg', () => {
    expect(partnerApiProblems('selorg', ['https://api.selorg.com/api/v1'])).toEqual([]);
    expect(partnerApiProblems('selorg', [])).toEqual([]);
  });

  it('refuses a partner with no API or with a Selorg host', () => {
    expect(partnerApiProblems('sodakku', [])).toHaveLength(1);
    expect(partnerApiProblems('sodakku', [''])).toHaveLength(1);
    expect(partnerApiProblems('sodakku', ['https://api.selorg.com/api/v1'])).toHaveLength(1);
    expect(partnerApiProblems('sodakku', ['https://dev-api.selorg.in/api/v1'])).toHaveLength(1);
    expect(partnerApiProblems('sodakku', ['https://api.sodakku.example/api/v1'])).toEqual([]);
    expect(partnerApiProblems('sodakku', ['https://selorg.com.evil.example/api/v1'])).toEqual([]);
  });
});
