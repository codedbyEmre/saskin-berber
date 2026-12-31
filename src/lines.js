// Everything the waiting customers say. Three steps: mutter, complain, revolt. Then what they say when something happens.
import * as english from './lines.en.js'; import { EN } from './i18n.js';
export const LINES = {
  trial: { name: 'Rıza Dayı',
    say: [
      ['Hrrr... pışşş...', 'Torna... açık kaldı... hrrr...', 'Mmm... iki ekmek al... hrrr...', 'Pışşş... altıya on var... hrrr...', 'Hrrr... beş dakka daha hanım...'],
      ['Hrrr... usta... sıra... pışşş...', 'Mmm... sıra kimde... hrrr...', 'Hrrr... çayım soğudu... pışşş...'],
      ['Hrrr... kalkacağım birazdan... pışşş...', 'Mmm... akşam oldu mu... hrrr...'],
    ],
    nick: ['Hı?! Kim kesildi?', 'Rüyamda torna kesti sandım...'], tea: ['Çay mı dedin... koy, koy... hrrr...', 'Şekersiz olsun... pışşş...'], calm: ['Hrrr... gel, gel...', 'Mmm... acele yok... hrrr...'], go: ['Ben gideyim, yatağım bekler beni!'],
    hi: ['Selamün aleyküm... iki dakika kestireyim.'], radio: ['Mmm... annem de söylerdi... hrrr...'],
  },
  hikmet: { name: 'Hikmet Amca',
    say: [
      ['Biz askerdeyken iki dakikada tıraş olurduk.', 'Bu gazeteyi ikinci kez okuyorum.', 'Rahmetli Berber Nuri olsa çoktan bitmişti.', 'Acelem yok evladım, emekliyim. Şimdilik.', 'Hava da ne güzel, parkta otururdum ben.'],
      ['Evladım, sakalım sen bakarken uzuyor.', 'Geldiğimde saçım siyahtı benim.', 'Gazete bitti, bulmacası da bitti.', 'İlacımın saati geldi geçiyor.', 'Bir kişiye bu kadar uğraşılır mı canım?'],
      ['Torunum sakal bıraktı, ben hâlâ buradayım!', 'Ben bu dükkânın açılışında da bekliyordum!', 'Kalkıyorum bak, dizim tuttu yoksa kalkmıştım!', 'Askerlik bile bitti, bu tıraş bitmedi!'],
    ],
    nick: ['Eyvah, ben evde kendim keserim.', 'Kolonyayı hazırla evladım, lazım olacak.'], tea: ['Hah, şimdi oldu. Eline sağlık.', 'Şekeri iki olsun, doktor duymasın.'], calm: ['Hadi bakalım, bekleriz.', 'Söz verdin, saatime bakıyorum.'], go: ['Ben gidip çınarın altında oturayım, daha hızlı biter!', 'Hadi eyvallah, sakalla yaşarım ben!'],
    hi: ['Kolay gelsin evladım. Sıra bende mi?'], radio: ['Aç evladım, aç şunun sesini.'],
  },
  yasar: { name: 'Kasap Yaşar',
    say: [
      ['Dükkânda kıyma bekliyor beni.', 'Çırağa beş dakika dedim, beş.', 'Yavaş yavaş, tabii. Et de dinlenir.', 'Şimdi kim bilir kaç müşteri geldi.', 'Usta, elin alışsın diye mi bakıyoruz?'],
      ['Ben bu sürede bir dana ayırırdım!', 'Kıyma kendi kendine köfte oldu, usta.', 'Çırak dükkânı devretmiştir şimdiye.', 'Satırı getireyim, daha çabuk biter mi?', 'Dolabın kapısı açık kaldıysa yandım.'],
      ['Usta, ver şu usturayı, ben yapayım!', 'Bu kuzu olsa çoktan kebap olmuştu!', 'Bıçak bende de var, ama ben kullanıyorum!', 'Kasabım ben kasap, heykel değilim!'],
    ],
    nick: ['Usta, bizde bile bu kadar kesilmiyor!', 'Eti ben keserim, sen kılı kes!'], tea: ['Çay iyi geldi, demi yerinde.', 'Hah, bir de yanına simit olsa.'], calm: ['İyi, ama kıyma beklemez.', 'Tamam usta, bir çaylık daha.'], go: ['Ben gidiyorum, kıyma yalnız kaldı!', 'Sakal kalsın, dükkân elden gidiyor!'],
    hi: ['Selam usta, iki dakikada çıkar mıyız?'], radio: ['Bu türküyü bizim çırak hep söyler.'],
  },
  cemal: { name: 'Taksici Cemal',
    say: [
      ['Taksimetre açık yalnız usta.', 'Arabayı ikinci sıraya bıraktım.', 'Bu trafikte bile bu kadar beklemedim.', 'Şu saatte havalimanı yolcusu çıkardı.', 'Kestirmeden gitsen usta?'],
      ['Usta, yeşil yandı, hadi!', 'Şu an gece tarifesine geçtik.', 'Köprü trafiği senden hızlı akıyor.', 'Sinyal verdin, dönmedin be usta.', 'Bu bekleyişle Ankara yapardım.'],
      ['Kornaya basacağım şimdi, haberin olsun!', 'Çekiciyi çağırdılar, görüyorum buradan!', 'Taksimetre yazmayı bıraktı, utandı!', 'Bas gaza usta, bas!'],
    ],
    nick: ['Kaza yaptın usta, tutanak tutalım mı?', 'Frene bas, frene!'], tea: ['Hah, mola yeri gibi oldu.', 'Çay tamam, benzin de alsak yola çıkarız.'], calm: ['Beklemeye alıyorum, ona göre.', 'Tamam, dörtlüleri yaktım.'], go: ['Yolcu çıktı usta, kaçtım ben!', 'Bu durakta iş yok, ben döndüm!'],
    hi: ['Selam usta! Arabayı kapıya bıraktım.'], radio: ['Usta bu kanal bizim taksidekinden net.'],
  },
  serkan: { name: 'Damat Serkan',
    say: [
      ['Nikâh beşte... beşte dedim.', 'Saat kaç oldu, bilen var mı?', 'Kayınpeder ilk izlenim önemli dedi.', 'Gelin hazırmış. Ben değilim.', 'Damatlık kırışmasa bari.'],
      ['Usta, nikâh memuru beni arıyor!', 'Kravatı üçüncü kez bağladım.', 'Şahidim de sakallı gelecek bu gidişle.', 'Gelin arabası kapıda dönüp duruyor.', 'Terledim, kolonya var mı?'],
      ['Usta, evleniyorum ben, bugün!', 'Kayınvalidem yolda, kaçacak yer yok!', 'Çocuğum olacak, hâlâ burada olacağım!', 'Fotoğraflarda sakallı çıkacağım, anlıyor musun!'],
    ],
    nick: ['Bana yapma onu, nikâhım var!', 'Düğüne yara bandıyla mı gideceğim?'], tea: ['Oh, elim titremiyor artık.', 'Sağ ol, sabahtan beri bir şey yemedim.'], calm: ['Peki, ama beşte usta, beşte!', 'Söz mü? Söz ver.'], go: ['Sakallı evleniyorum, hakkını helal et!', 'Gelin gitti, ben de gidiyorum!'],
    hi: ['Usta, nikâh beşte! Sıra var mı?'], radio: ['Düğünde de bunu çalın diyeceğim!'],
  },
};
// Said in the chair: what he wants, and how he finds the work (the shave, the haircut).
export const CHAIR_LINES = {
  trial: { name: 'Rıza Dayı', want: { beard: ['Saç mı kaldı usta? Sakalı al sen.'] }, shave: { happy: ['Ellerine sağlık usta, bebek gibi oldum!'], meh: ['Biraz yandı ama olsun, sağ ol.'], angry: ['Usta bu ne! Torna tezgâhı daha nazik!'] } },
  hikmet: { name: 'Hikmet Amca', want: { beard: ['Sakal evladım. Torunu öperken batıyormuş.'], hair: ['Saç evladım. Hanım beni aslan sanmış.'], both: ['İkisi de evladım, nüfus cüzdanıma benzet.'] },
    shave: { happy: ['Allah razı olsun evladım, yirmi yaş gençleştim!'], meh: ['Eh, askerdekinden iyi. Sağ ol.'], angry: ['Evladım sen tıraş mı ettin, rende mi?'] }, cut: { happy: ['Oh, başım hafifledi. Eline sağlık evladım!'], meh: ['Bir yanı yamuk ama ben de yamuğum zaten.'], angry: ['Evladım bu saç mı, sürülmüş tarla mı?'] } },
  yasar: { name: 'Kasap Yaşar', want: { beard: ['Sakal usta. Kıymaya düşecek diye korkuyorum.'], hair: ['Saç usta. Boneye sığmıyor artık.'], both: ['Saç, sakal, hepsi. Kemiği kalsın yeter.'] },
    shave: { happy: ['Helal olsun usta! Pirzola benden.'], meh: ['Sinirli yerleri kalmış ama idare eder.'], angry: ['Usta ben kasabım, bu kadarını ben yapmam!'] }, cut: { happy: ['Tam kıvamında usta, eline sağlık!'], meh: ['Kenarı kaçmış, neyse, bone takarım.'], angry: ['Usta, kafayı kuşbaşı doğramışsın!'] } },
  cemal: { name: 'Taksici Cemal', want: { beard: ['Sakal usta. Ehliyetteki adam ben değilim artık.'], hair: ['Kasketi çıkardım, saçı al usta.'], both: ['Komple bakım usta: saç, sakal, hepsi.'] },
    shave: { happy: ['Yağ gibi oldu usta, eline sağlık!'], meh: ['Yol biraz bozuktu ama vardık.'], angry: ['Usta her çukura girdin be!'] }, cut: { happy: ['Sıfır kilometre oldum usta, sağ ol!'], meh: ['Biraz sağa çekiyor ama gider.'], angry: ['Usta bu saç hasar kaydına girer!'] } },
  serkan: { name: 'Damat Serkan', want: { beard: ['Sakal! Gelin batan sakal istemiyor.'], hair: ['Saç usta! Damat tıraşı olsun.'], both: ['Saç da sakal da! Nikâha böyle çıkamam!'] },
    shave: { happy: ['Süper oldu usta! Düğüne beklerim!'], meh: ['Kızarıklık fotoğrafta çıkmaz, değil mi?'], angry: ['Usta! Gelin beni böyle mi görecek?'] }, cut: { happy: ['Damat gibi oldum! Ha, zaten damadım!'], meh: ['Fotoğrafı öbür yandan çektiririm artık.'], angry: ['Gelin bunu görürse hayır der!'] } },
};
// What he tells while he is being shaved or cut: three parts each, the last one is the joke, and he laughs at it himself.
export const STORIES = {
  trial: [['Geçen dükkâna bir adam geldi, elinde musluk.', 'Usta bu damlıyor dedi. Baktım, musluk sağlam.', 'Meğer yağmurda gelmiş, damlayan kendisiymiş!'],
    ['Bizim çırağa metreyi getir dedim.', 'Yarım saat yok. Baktım, dükkânı ölçüyor.', 'Usta, metre dört metre yirmi çıktı dedi!']],
  hikmet: [['Torun bana telefon aldı, konuşunca anlıyormuş.', 'Hanımı ara dedim, harita açıldı.', 'İki saat yürüdüm evladım, hanım evdeymiş!'],
    ['Doktor bana durmadan yürüyeceksin dedi.', 'Üç gündür yürüyorum evladım.', 'Aradım, doktor bey Eskişehir\'deyim, döneyim mi dedim!']],
  yasar: [['Dün bir teyze geldi, yağsız kıyma istedi.', 'Çektim. Bu çok kuru, az yağ kat dedi.', 'Kattım. Bu sefer de ben diyetteyim dedi!'],
    ['Kediye bir kere ciğer verdim, bir kere.', 'Ertesi gün üç kedi geldi, sıraya girdiler.', 'Dün biri kapıda ötekilere numara dağıtıyordu!']],
  cemal: [['Geçen biri bindi, şu çekiciyi takip et dedi.', 'Kırk dakika gittik, zor yetiştik.', 'Meğer çekicinin üstündeki kendi arabasıymış!'],
    ['Gece bir teyze bindi, yavaş git evladım dedi.', 'Yavaşladım. Daha yavaş dedi.', 'En son indi, yürüyerek beni geçti!']],
  serkan: [['Kız istemeye gittik, kahveme tuz koymuşlar.', 'Hiç belli etmedim, hepsini içtim.', 'Meğer o fincan kayınpederinmiş!'],
    ['Damatlığı denedim, ceket dar geldi.', 'Terzi nefesini tut dedi, tuttum.', 'Nikâh bitene kadar da bırakma dedi!']],
};
// told to hold still: the first time he takes it well, the second time he does not
export const HUSHED = { trial: ['Tamam usta, mengeneye girdim say.', 'İyi, konuşmuyorum ben de.'], hikmet: ['Peki evladım, hazır oldayım.', 'Bir daha da anlatmam evladım.'], yasar: ['Tamam usta, kancadaki et gibi duruyorum.', 'İyi, sustum. Kıymaya anlatırım.'], cemal: ['El frenini çektim usta.', 'Tamam, kontağı kapattım, konuşmuyorum.'], serkan: ['Nefes alabilir miyim bari?', 'Peki, nikâha kadar tek kelime yok.'] };
export const HELLO = { trial: 'Usta, dinliyor musun beni?', hikmet: 'Evladım, kulağın bende mi?', yasar: 'Usta, duvara mı anlatıyorum?', cemal: 'Usta, telsiz çekmiyor galiba?', serkan: 'Usta, beni duyan var mı?' };
// hot towel, a burnt ear, cologne on good skin, cologne on a sore face
export const RITE_LINES = {
  trial: { towel: 'Ohh... Dünya varmış usta.', burn: 'Yandım! Kaynak mı yapıyorsun?', fresh: 'Oh, limon gibi oldum!', sting: 'Yandı yandı yandı!' },
  hikmet: { towel: 'Ohh... Hamama gelmiş gibiyim.', burn: 'Yandım evladım! Kulak o, soba değil!', fresh: 'Oh, bayram geldi sandım.', sting: 'Of evladım, gözümden yaş geldi!' },
  yasar: { towel: 'Ohh... Güveçte kuzu gibiyim.', burn: 'Yandım! Mangala döndük usta!', fresh: 'Oh, kıyma kokusu gitti.', sting: 'Of! Tuz bassan bu kadar yakmaz!' },
  cemal: { towel: 'Ohh... Kaloriferi açtın usta.', burn: 'Yandım! Motor hararet yaptı!', fresh: 'Oh, bütün camları açtın usta.', sting: 'Of! Egzoz gibi yaktı!' },
  serkan: { towel: 'Ohh... Nikâhı unuttum bir an.', burn: 'Yandım! Kulaksız mı evleneyim?', fresh: 'Oh, şimdi damat kokuyorum!', sting: 'Of! Ağlıyorum, mutluluktan değil!' },
};
// Rıza Dayı in the chair: nodding off, snoring, jerking awake, being woken
export const DOZE_LINES = { nod: 'Hıı... sen devam et usta...', snore: 'Hrrr... pışşş...', jerk: 'Ha! Torna açık kaldı!', woke: 'Ha? İçim geçmiş, kusura bakma.' };
export const COMING = ['Geliyorum abi!', 'Bitti bitti, sıra sende!', 'İki dakika abi, iki!', 'Az kaldı, vallahi az kaldı!'];
// Under the name while the shop opens.
export const OPENING = ['Havlular ısınıyor', 'Usturalar bileniyor', 'Kolonya şişesi doldu', 'Çaylar demleniyor'];
// in English the same shelves are filled from the other book, before anybody reads them
if (EN) for (const [name, mine] of Object.entries({ LINES, CHAIR_LINES, STORIES, HUSHED, HELLO, RITE_LINES, DOZE_LINES, COMING, OPENING })) { if (Array.isArray(mine)) mine.splice(0, mine.length, ...english[name]); else Object.assign(mine, english[name]); }
