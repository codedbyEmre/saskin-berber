// Everything said in the shop, in English. The same shape as lines.js, line for line: tools/test-english.mjs holds them together.
export const LINES = {
  trial: { name: 'Old Rıza',
    say: [
      ['Zzz... psshh...', 'The lathe... still running... zzz...', 'Mmm... two loaves... zzz...', 'Psshh... ten to six... zzz...', 'Zzz... five more minutes, dear...'],
      ['Zzz... barber... my turn... psshh...', 'Mmm... whose turn is it... zzz...', 'Zzz... my tea went cold... psshh...'],
      ['Zzz... getting up any minute... psshh...', 'Mmm... is it evening yet... zzz...'],
    ],
    nick: ['Huh?! Who got cut?', 'I dreamt the lathe got me...'], tea: ['Did you say tea... pour it... zzz...', 'No sugar for me... psshh...'], calm: ['Zzz... come, come...', 'Mmm... no rush... zzz...'], go: ["I'm off, my bed is waiting for me!"],
    hi: ['Peace be with you... a little nap first.'], radio: ['Mmm... my mum sang this... zzz...'],
  },
  hikmet: { name: 'Uncle Hikmet',
    say: [
      ['In the army a shave took two minutes.', 'I am reading this paper a second time.', 'Old Barber Nuri would be done by now.', 'No rush, son, I am retired. For now.', 'Lovely day. I could be in the park.'],
      ['Son, my beard grows while you watch.', 'My hair was black when I came in.', 'Paper finished. Crossword finished.', 'It is past time for my pills.', 'All that fuss over one man?'],
      ['My grandson has a beard now!', 'I was waiting when this shop opened!', 'I would get up, if my knee let me!', 'Army service ended. This shave will not!'],
    ],
    nick: ["Good grief, I'll shave at home.", "Get the cologne ready, you'll need it."], tea: ['Ah, that is better. Bless you.', "Two sugars. Don't tell my doctor."], calm: ["All right then, we'll wait.", "You promised. I'm watching the clock."], go: ["I'll sit under the plane tree instead!", 'Goodbye. I can live with a beard!'],
    hi: ['Good day to you, son. Am I next?'], radio: ['Turn it up, son, turn it up.'],
  },
  yasar: { name: 'Yaşar the Butcher',
    say: [
      ['There is mince waiting at my shop.', 'I told my lad five minutes. Five.', 'Take it slow. Meat needs resting too.', 'Who knows how many customers came.', 'Are we watching you learn, barber?'],
      ['I could have carved a whole cow!', 'My mince has turned into meatballs.', 'My lad has sold the shop by now.', 'Want my cleaver? Might be quicker.', "If the fridge door is open, I'm done."],
      ["Hand me that razor, I'll do it!", 'A lamb would be kebab by now!', 'I have knives too, and I use them!', "I'm a butcher, not a statue!"],
    ],
    nick: ['We cut less than that at my shop!', 'I cut the meat. You cut the hair!'], tea: ['Good tea. Brewed just right.', 'A bagel with it would be nice.'], calm: ["Fine, but mince won't wait.", "Okay, one more glass's worth."], go: ["I'm off, my mince is all alone!", 'Keep the beard, I have a shop to save!'],
    hi: ['Hi barber, out in two minutes?'], radio: ['My lad sings this one all day.'],
  },
  cemal: { name: 'Cabbie Cemal',
    say: [
      ['The meter is running, you know.', 'My cab is double parked.', "I don't wait this long in traffic.", 'I would have had an airport fare.', 'Take a short cut, barber?'],
      ['Green light, barber, go!', "We're on the night rate now.", 'Bridge traffic moves faster than you.', 'You signalled and never turned.', 'I could have driven to Ankara.'],
      ["I'm about to lean on my horn!", 'I can see the tow truck from here!', 'The meter gave up out of shame!', 'Step on it, barber, step on it!'],
    ],
    nick: ["That's a crash. Want a report?", 'Brake, man, brake!'], tea: ['Ah, a proper rest stop.', "Tea's done. Now fuel, and off we go."], calm: ["I'm on hold, but hurry.", "Fine, hazard lights are on."], go: ['Got a fare, barber, I am gone!', "No business at this stop, I'm off!"],
    hi: ['Hi barber! Cab is at the door.'], radio: ['Clearer than the radio in my cab.'],
  },
  serkan: { name: 'Serkan the Groom',
    say: [
      ['Wedding at five... I said five.', 'Does anyone know the time?', 'My father-in-law is strict on looks.', "The bride is ready. I'm not.", "Hope my suit doesn't crease."],
      ['The registrar is calling me!', 'I have tied this tie three times.', 'My best man will be bearded too.', 'The wedding car is circling outside.', "I'm sweating. Got any cologne?"],
      ["I'm getting married, today!", "My mother-in-law is on her way!", "I'll still be here with grandkids!", 'I will be bearded in every photo!'],
    ],
    nick: ["Not to me, I'm getting married!", 'A plaster at my own wedding?'], tea: ['Oh, my hands stopped shaking.', 'Thanks, I have not eaten all day.'], calm: ['Fine, but five, barber, five!', 'Promise? Promise me.'], go: ['Bearded groom it is. Farewell!', "The bride left, so I'm leaving too!"],
    hi: ['Barber, wedding at five! Is there a queue?'], radio: ['They must play this at my wedding!'],
  },
};
export const CHAIR_LINES = {
  trial: { name: 'Old Rıza', want: { beard: ['What hair is left? Just the beard.'] }, shave: { happy: ["Bless your hands, I'm smooth as a baby!"], meh: ['Stung a bit, but never mind. Thanks.'], angry: ['What was that! My lathe is gentler!'] } },
  hikmet: { name: 'Uncle Hikmet', want: { beard: ['The beard, son. It pricks my grandson.'], hair: ['Hair, son. My wife took me for a lion.'], both: ['Both, son. Make me match my ID photo.'] },
    shave: { happy: ['Bless you, son, I feel twenty years younger!'], meh: ['Well, better than the army. Thanks.'], angry: ['Did you shave me or grate me?'] }, cut: { happy: ["Ah, my head feels light. Bless you!"], meh: ["One side is crooked, but so am I."], angry: ['Is this a haircut or a ploughed field?'] } },
  yasar: { name: 'Yaşar the Butcher', want: { beard: ["The beard. It's about to drop in the mince."], hair: ["The hair. It won't fit in my cap."], both: ['Hair, beard, the lot. Leave the bones.'] },
    shave: { happy: ['Well done, barber! Chops are on me.'], meh: ['A few sinews left, but it will do.'], angry: ["I'm a butcher and even I wouldn't!"] }, cut: { happy: ['Done to a turn, barber. Thank you!'], meh: ["The edge slipped. I'll wear a cap."], angry: ['You diced my whole head!'] } },
  cemal: { name: 'Cabbie Cemal', want: { beard: ["The beard. I don't match my licence."], hair: ['Cap is off. Do the hair, barber.'], both: ['Full service: hair, beard, the lot.'] },
    shave: { happy: ['Smooth as butter, barber. Cheers!'], meh: ['Bumpy road, but we got there.'], angry: ['You hit every single pothole!'] }, cut: { happy: ['Brand new, zero miles. Thanks!'], meh: ["Pulls to the right, but it'll run."], angry: ["This goes on the insurance!"] } },
  serkan: { name: 'Serkan the Groom', want: { beard: ['The beard! The bride hates stubble.'], hair: ['Hair, barber! A groom cut.'], both: ["Hair and beard! I can't marry like this!"] },
    shave: { happy: ['Superb, barber! Come to the wedding!'], meh: ["The redness won't show in photos, right?"], angry: ['Is this how my bride will see me?'] }, cut: { happy: ['I look like a groom! Oh, I am one!'], meh: ["I'll get my photos from the other side."], angry: ["If she sees this, she'll say no!"] } },
};
export const STORIES = {
  trial: [['A man walked in holding a tap.', 'He said it drips. I checked: it was fine.', 'He had come in the rain. He was the drip!'],
    ['I told my apprentice: get the metre stick.', 'Half an hour. He was measuring the shop.', 'Boss, the stick is four metres twenty, he said!']],
  hikmet: [['My grandson got me a phone that listens.', 'I said call my wife. It opened a map.', 'I walked two hours. She was at home!'],
    ['My doctor said: walk, do not stop.', "I've been walking for three days, son.", "I rang him: I'm two cities away, turn back?"]],
  yasar: [['A lady came in wanting lean mince.', 'I ground it. Too dry, she said, add fat.', "I did. Now she's on a diet, she said!"],
    ['I gave a cat some liver once. Once.', 'Next day three cats came, in a queue.', 'Yesterday one was handing out tickets!']],
  cemal: [['A man got in and said: follow that tow truck.', 'Forty minutes. We barely caught it.', "The car on the back was the man's own!"],
    ['A lady got in at night: drive slowly.', 'I slowed down. Slower, she said.', 'She got out and overtook me on foot!']],
  serkan: [["At her family's, they salted my coffee.", 'I drank every drop with a straight face.', "It was my father-in-law's cup!"],
    ['I tried the groom suit. The jacket was tight.', 'Hold your breath, said the tailor.', "Don't let go till the wedding is over!"]],
};
export const HUSHED = { trial: ["Okay, pretend I'm in a vice.", "Fine, I won't talk either."], hikmet: ['Very well, son, standing to attention.', "I won't tell you another one, son."], yasar: ['Okay, still as meat on a hook.', "Fine, I'll tell the mince instead."], cemal: ['Handbrake is on, barber.', "Fine, engine off, not a word."], serkan: ['May I breathe, at least?', 'Fine, not a word till the wedding.'] };
export const HELLO = { trial: 'Barber, are you listening?', hikmet: 'Son, are your ears with me?', yasar: 'Am I talking to the wall?', cemal: 'Bad radio signal, barber?', serkan: 'Hello, can anybody hear me?' };
export const RITE_LINES = {
  trial: { towel: 'Ohh... this is the life.', burn: "Ouch! Are you welding?", fresh: 'Oh, fresh as a lemon!', sting: 'It burns, it burns!' },
  hikmet: { towel: 'Ohh... like a day at the baths.', burn: "Ouch! That's an ear, not a stove!", fresh: 'Oh, smells like a holiday.', sting: 'Oh son, my eyes are watering!' },
  yasar: { towel: "Ohh... like lamb in a clay pot.", burn: "Ouch! I'm not a barbecue!", fresh: 'Oh, no more mince smell.', sting: 'Salt would sting less than that!' },
  cemal: { towel: 'Ohh... you turned the heater on.', burn: 'Ouch! My engine overheated!', fresh: 'Oh, all the windows are open.', sting: 'Ow! Burns like exhaust fumes!' },
  serkan: { towel: 'Ohh... forgot the wedding for a bit.', burn: 'Ouch! Marry with one ear?', fresh: 'Oh, now I smell like a groom!', sting: "Ow! These aren't tears of joy!" },
};
export const DOZE_LINES = { nod: 'Mmm... you carry on...', snore: 'Zzz... psshh...', jerk: 'Ha! The lathe is still on!', woke: 'Huh? Dozed off, sorry about that.' };
export const COMING = ["Coming, brother!", "Done in a tick, you're next!", 'Two minutes, just two!', 'Nearly there, I swear!'];
export const OPENING = ['Warming the towels', 'Sharpening the razors', 'Filling the cologne', 'Brewing the tea'];
