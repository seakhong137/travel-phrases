import { buildSsml, VOICES, parseEnv } from './tts.mjs';

test('buildSsml escapes text and sets voice and language', () => {
  const s = buildSsml('Tôi & bạn <đi>', 'vi-VN-HoaiMyNeural');
  expect(s).toContain('xml:lang="vi-VN"');
  expect(s).toContain('<voice name="vi-VN-HoaiMyNeural">');
  expect(s).toContain('Tôi &amp; bạn &lt;đi&gt;');
  expect(buildSsml('你好', 'zh-CN-XiaoxiaoNeural')).toContain('xml:lang="zh-CN"');
});

test('sample voices exist for both languages', () => {
  expect(VOICES.vi.length).toBeGreaterThanOrEqual(2);
  expect(VOICES.zh.length).toBeGreaterThanOrEqual(2);
});

test('parseEnv reads KEY=value lines and ignores comments', () => {
  expect(parseEnv('# c\nAZURE_SPEECH_KEY=abc\nAZURE_SPEECH_REGION = southeastasia\n')).toEqual({
    AZURE_SPEECH_KEY: 'abc', AZURE_SPEECH_REGION: 'southeastasia',
  });
});
