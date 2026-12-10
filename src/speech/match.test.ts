import { normalize, matchSpeech } from './match';

test('vi normalize keeps diacritics, strips punctuation and case', () => {
  expect(normalize('Cảm ơn!', 'vi')).toBe('cảm ơn');
  expect(normalize('  Xin   chào,  anh ', 'vi')).toBe('xin chào anh');
  // NFD input becomes NFC
  expect(normalize('Cảm ơn'.normalize('NFD'), 'vi')).toBe('cảm ơn');
});
test('vi tones matter', () => {
  expect(matchSpeech('Cảm ơn', ['cam on'], 'vi').pass).toBe(false);
  expect(matchSpeech('Cảm ơn', ['cám ơn'], 'vi').pass).toBe(false);
  expect(matchSpeech('Cảm ơn', ['cảm ơn'], 'vi').pass).toBe(true);
});
test('zh normalize strips spaces and punctuation', () => {
  expect(normalize('你好！', 'zh')).toBe('你好');
  expect(normalize('多少 钱?', 'zh')).toBe('多少钱');
});
test('passes when any alternative matches', () => {
  expect(matchSpeech('谢谢', ['写写', '谢谢'], 'zh')).toEqual({ pass: true, heard: '谢谢' });
});
test('allows small extras added by the recogniser', () => {
  expect(matchSpeech('谢谢', ['谢谢啊'], 'zh').pass).toBe(true);
  expect(matchSpeech('谢谢', ['谢谢你们大家'], 'zh').pass).toBe(false);
  expect(matchSpeech('Cảm ơn', ['cảm ơn ạ'], 'vi').pass).toBe(true);
  expect(matchSpeech('Cảm ơn', ['cảm ơn anh nhiều'], 'vi').pass).toBe(false);
});
test('fails with the first alternative shown', () => {
  expect(matchSpeech('你好', ['泥嚎', '你号'], 'zh')).toEqual({ pass: false, heard: '泥嚎' });
  expect(matchSpeech('你好', [], 'zh')).toEqual({ pass: false, heard: '' });
});
