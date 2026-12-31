// The customers' faces (weights of the face kit's identity shapes, 1 = one standard deviation) and the expressions the game uses.
export const FACES = {
  trial: { skin: 'm015', mix: { 0: 0.4, 1: -0.5, 2: 0.3 } },
  hikmet: { skin: 'm004', mix: { 0: 0.9, 1: 0.7, 2: -0.6, 3: 0.5, 5: -0.7, 8: 0.6 } },
  yasar: { skin: 'yasar', mix: { 0: 1.5, 1: 0.6, 2: 0.8, 4: -0.6, 6: 0.7 } },
  cemal: { skin: 'cemal', mix: { 0: -0.3, 1: -0.9, 2: 0.4, 3: -0.8, 4: 0.9, 7: 0.7 } },
  serkan: { skin: 'serkan', mix: { 0: -1.1, 1: 0.3, 2: -0.5, 5: 0.6, 6: -0.6, 9: 0.5 } },
};
// where each skin comes from; `clean`: the photo has a beard or a cap painted on, so those places borrow the pores of a shaven face in this man's own tone
export const SKINS = { m004: ['rocketbox/m004.fbx', 'rocketbox/m004_color.png'], m015: ['rocketbox/m015.fbx', 'rocketbox/m015_color.png'], yasar: ['people/yasar/yasar.fbx', 'people/yasar/head_color.png'], cemal: ['people/cemal/cemal.fbx', 'people/cemal/head_color.png', { clean: 'm015', cap: 7.6 }], serkan: ['people/serkan/serkan.fbx', 'people/serkan/head_color.png'] };
const both = (n, w = 1) => [[n + '_L', w], [n + '_R', w]];
export const EXPRESSIONS = {
  open: [['jawOpen', 1]], funnel: [['mouthFunnel', 1]], pucker: [['mouthPucker', 1]], smile: both('mouthSmile'), frown: both('mouthFrown'),
  stretch: both('mouthStretch'), upper: both('mouthUpperUp'), side: [['jawLeft', 1]], brows: [...both('browInnerUp'), ...both('browOuterUp')], angry: both('browDown'),
  blinkL: [['eyeBlink_L', 1]], blinkR: [['eyeBlink_R', 1]], squint: [...both('eyeSquint'), ...both('cheekSquint')], wide: both('eyeWide'), puff: both('cheekPuff'),
};
