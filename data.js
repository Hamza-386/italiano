// محتوى التطبيق. كل سطر: الإيطالية | النطق بحروف عربية | المعنى | ملاحظة (اختيارية)
// {name} و {from} يُستبدلان باسم المستخدم وبلده.
// لا تغيّر ترتيب الجمل داخل الدرس: التقدّم محفوظ حسب رقم الجملة. أضف الجديد في الآخر.
const rows = s => s.trim().split('\n').map(l => {
  const [it, pr, ar, note] = l.split('|').map(x => x.trim());
  return { it, pr, ar, note };
});
// الحوار: يبدأ السطر بـ A (الشخص الآخر) أو B (أنت)
const talk = s => s.trim().split('\n').map(l => {
  const [who, it, pr, ar] = l.split('|').map(x => x.trim());
  return { me: who === 'B', it, pr, ar };
});

const COUNTRIES = [
  ['المغرب', 'dal Marocco', 'دال ماروكّو'], ['الجزائر', "dall'Algeria", 'دالّالجيريا'],
  ['تونس', 'dalla Tunisia', 'دالّا تونيزيا'], ['ليبيا', 'dalla Libia', 'دالّا ليبيا'],
  ['مصر', "dall'Egitto", 'دالّيجيتّو'], ['السودان', 'dal Sudan', 'دال سودان'],
  ['فلسطين', 'dalla Palestina', 'دالّا پاليستينا'], ['الأردن', 'dalla Giordania', 'دالّا جوردانيا'],
  ['لبنان', 'dal Libano', 'دال ليبانو'], ['سوريا', 'dalla Siria', 'دالّا سيريا'],
  ['العراق', "dall'Iraq", 'دالّيراك'], ['السعودية', "dall'Arabia Saudita", 'دالّارابيا ساوديتا'],
  ['اليمن', 'dallo Yemen', 'دالّو يِمِن']
];

const LESSONS = [
{ id: 'l1', t: 'كلمات النجاة', s: 'أول عشر جمل تحتاجها منذ اليوم', p: rows(`
Buongiorno|بوون جورنو|صباح الخير / نهارك سعيد|تقال حتى العصر، وبعدها: Buonasera
Grazie mille|گراتسيه ميلّه|شكرًا جزيلًا
Prego|پريگو|عفوًا / تفضّل
Per favore|پير فاڤوره|من فضلك
Scusi|سكوزي|عذرًا (بأدب، لشخص لا تعرفه)|مع صديق قل: Scusa
Mi dispiace|مي ديسپياتشه|أنا آسف
Non capisco|نون كاپيسكو|لا أفهم
Può ripetere, per favore?|پوو ريپيتيره پير فاڤوره|هل يمكنك أن تعيد من فضلك؟
Può parlare più lentamente?|پوو پارلاره پيو لينتامينته|هل يمكنك التكلم ببطء أكثر؟
Parlo solo un po' di italiano|پارلو سولو اون پو دي إيتاليانو|أتكلم القليل فقط من الإيطالية
`), d: { t: 'شخص يكلّمك في الشارع', l: talk(`
A|Buongiorno! Scusi, sa dov'è la farmacia?||صباح الخير! عذرًا، هل تعرف أين الصيدلية؟
B|Scusi, non capisco|سكوزي، نون كاپيسكو|عذرًا، لا أفهم
A|La farmacia. Lei è di qui?||الصيدلية. هل أنت من هنا؟
B|Può parlare più lentamente?|پوو پارلاره پيو لينتامينته|هل يمكنك التكلم ببطء أكثر؟
A|Certo! Dov'è la farmacia?||طبعًا! أين الصيدلية؟
B|Mi dispiace, non lo so|مي ديسپياتشه، نون لو سو|آسف، لا أعرف
A|Va bene, grazie lo stesso!||حسنًا، شكرًا على كل حال!
B|Prego, buona giornata|پريگو، بوونا جورناتا|عفوًا، يومًا سعيدًا
`) } },
{ id: 'l2', t: 'التعارف', s: 'اسمك، بلدك، ومنذ متى أنت هنا', p: rows(`
Mi chiamo {name}|مي كيامو …|اسمي {name}
Come si chiama?|كومه سي كياما|ما اسمك؟ (بأدب)
Come ti chiami?|كومه تي كيامي|ما اسمك؟ (لشاب أو صديق)
Piacere di conoscerti|پياتشيره دي كونوشيرتي|سعيد بمعرفتك|بأدب مع شخص أكبر أو في مكتب: Piacere di conoscerla
Di dove sei?|دي دوڤه سيي|من أين أنت؟
Vengo {from}|ڤينگو {fromPr}|أنا من {country}
Come stai?|كومه ستاي|كيف حالك؟
Sto bene, grazie, e tu?|ستو بينه، گراتسيه، إه تو|أنا بخير، شكرًا، وأنت؟
Abito qui da poco|آبيتو كْوِي دا پوكو|أسكن هنا منذ وقت قصير
Sto imparando l'italiano|ستو إيمپاراندو ليتاليانو|أنا أتعلّم الإيطالية
`), d: { t: 'تتعرّف على جارك', l: talk(`
A|Ciao! Sei nuovo qui?||أهلًا! أنت جديد هنا؟
B|Sì, abito qui da poco|سي، آبيتو كْوِي دا پوكو|نعم، أسكن هنا منذ وقت قصير
A|Piacere, io sono Marco. Come ti chiami?||تشرفنا، أنا ماركو. ما اسمك؟
B|Piacere, mi chiamo {name}|پياتشيره، مي كيامو …|تشرفنا، اسمي {name}
A|Di dove sei?||من أين أنت؟
B|Vengo {from}|ڤينگو {fromPr}|أنا من {country}
A|Bello! Parli già bene!||جميل! أنت تتكلم جيدًا!
B|Grazie, sto imparando l'italiano|گراتسيه، ستو إيمپاراندو ليتاليانو|شكرًا، أنا أتعلم الإيطالية
`) } },
{ id: 'l3', t: 'في البار والمطعم', s: 'اطلب وادفع بثقة', p: rows(`
Vorrei un caffè|ڤورّيي اون كافّيه|أريد قهوة (بأدب)|كلمة Vorrei هي مفتاح كل طلب. وقهوتهم صغيرة ومركّزة
Un cappuccino e un cornetto|اون كاپّوتّشينو إه اون كورنيتّو|كابتشينو وكرواسون|في شمال إيطاليا يسمّونه غالبًا brioche
Un bicchiere d'acqua, per favore|اون بيكّييره داكّوا، پير فاڤوره|كأس ماء من فضلك
Quanto costa?|كوانتو كوستا|كم سعره؟
Il conto, per favore|إيل كونتو، پير فاڤوره|الحساب من فضلك
Posso pagare con la carta?|پوسّو پاگاره كون لا كارتا|هل يمكنني الدفع بالبطاقة؟
Da portare via|دا پورتاره ڤيا|سفري (لآخذه معي)
Non mangio carne di maiale|نون مانجو كارنه دي مايالِه|لا آكل لحم الخنزير|انتبه: prosciutto و salame و pancetta تكون عادةً من لحم الخنزير
C'è alcol in questo piatto?|تشيه ألكول إن كويستو پياتّو|هل يوجد كحول في هذا الطبق؟
Un tavolo per due, per favore|اون تاڤولو پير دويه، پير فاڤوره|طاولة لشخصين من فضلك
`), d: { t: 'تطلب قهوة في البار', l: talk(`
A|Buongiorno, mi dica!||صباح الخير، تفضّل ماذا تريد؟
B|Buongiorno, vorrei un caffè, per favore|بوون جورنو، ڤورّيي اون كافّيه، پير فاڤوره|صباح الخير، أريد قهوة من فضلك
A|Certo. Altro?||طبعًا. شيء آخر؟
B|Un cornetto e un bicchiere d'acqua|اون كورنيتّو إه اون بيكّييره داكّوا|كرواسون وكأس ماء
A|Ecco a Lei.||تفضّل.
B|Grazie, quanto costa?|گراتسيه، كوانتو كوستا|شكرًا، كم السعر؟
A|Tre euro.||ثلاثة يورو.
B|Posso pagare con la carta?|پوسّو پاگاره كون لا كارتا|هل يمكنني الدفع بالبطاقة؟
A|Sì, certo. Buona giornata!||نعم طبعًا. يومًا سعيدًا!
`) } },
{ id: 'l4', t: 'الأرقام والأسعار', s: 'من واحد إلى مئة', p: rows(`
Uno, due, tre|اونو، دويه، تريه|1، 2، 3
Quattro, cinque, sei|كواتّرو، تشينكوه، سيي|4، 5، 6
Sette, otto, nove, dieci|سيتّه، أوتّو، نوڤه، دييتشي|7، 8، 9، 10
Undici, dodici, tredici|اونديتشي، دوديتشي، تريديتشي|11، 12، 13
Quindici, venti, trenta|كوينديتشي، ڤينتي، ترينتا|15، 20، 30
Quaranta, cinquanta, sessanta|كوارانتا، تشينكوانتا، سيسّانتا|40، 50، 60
Settanta, ottanta, novanta|سيتّانتا، أوتّانتا، نوڤانتا|70، 80، 90
Cento euro|تشينتو إيورو|مئة يورو|كلمة euro لا تتغيّر في الجمع
Due euro e cinquanta|دويه إيورو إه تشينكوانتا|يوروان ونصف (2,50)
È troppo caro|إيه تروپّو كارو|هذا غالٍ جدًا
Quattordici, sedici|كواتّورديتشي، سيديتشي|14، 16
Diciassette, diciotto, diciannove|ديتشاسّيتّه، ديتشوتّو، ديتشانّوڤه|17، 18، 19
Ventuno, ventidue, ventitré|ڤينتونو، ڤينتيدويه، ڤينتيتريه|21، 22، 23|العشرات + الرقم. مع uno و otto يسقط آخر حرف: ventuno، ventotto
`), d: { t: 'تشتري من السوق', l: talk(`
A|Buongiorno, desidera?||صباح الخير، ماذا ترغب؟
B|Buongiorno, quanto costano le mele?|بوون جورنو، كوانتو كوستانو ليه ميله|صباح الخير، بكم التفاح؟
A|Due euro e cinquanta al chilo.||يوروان ونصف للكيلو.
B|Vorrei un chilo, per favore|ڤورّيي اون كيلو، پير فاڤوره|أريد كيلو من فضلك
A|Ecco. Altro?||تفضّل. شيء آخر؟
B|No grazie, basta così|نو گراتسيه، باستا كوزي|لا شكرًا، هذا يكفي
A|Allora, due euro e cinquanta.||إذن، يوروان ونصف.
B|Ecco dieci euro|إيكّو دييتشي إيورو|تفضّل عشرة يورو
`) } },
{ id: 'l5', t: 'الاتجاهات', s: 'أن تسأل وأن تفهم الجواب', p: rows(`
Dov'è la stazione?|دوڤيه لا ستاتسيونه|أين المحطة؟
Dov'è il bagno?|دوڤيه إيل بانيو|أين الحمّام؟
Come arrivo in centro?|كومه أرّيڤو إن تشينترو|كيف أصل إلى وسط المدينة؟
È lontano?|إيه لونتانو|هل هو بعيد؟
È qui vicino|إيه كْوِي ڤيتشينو|إنه قريب من هنا
A destra|أ ديسترا|إلى اليمين
A sinistra|أ سينيسترا|إلى اليسار
Sempre dritto|سيمپره دريتّو|على طول، إلى الأمام
Mi sono perso|مي سونو پيرسو|لقد تُهت|المؤنث: Mi sono persa
Cerco questo indirizzo|تشيركو كويستو إينديريتسّو|أبحث عن هذا العنوان
`), d: { t: 'تسأل عن المحطة', l: talk(`
B|Scusi, dov'è la stazione?|سكوزي، دوڤيه لا ستاتسيونه|عذرًا، أين المحطة؟
A|Vada sempre dritto, poi a destra.||امشِ على طول، ثم إلى اليمين.
B|È lontano?|إيه لونتانو|هل هي بعيدة؟
A|No, dieci minuti a piedi.||لا، عشر دقائق مشيًا.
B|Allora, dritto e poi a destra?|ألّورا، دريتّو إه پوي أ ديسترا|إذن، على طول ثم إلى اليمين؟
A|Esatto!||بالضبط!
B|Grazie mille, buona giornata|گراتسيه ميلّه، بوونا جورناتا|شكرًا جزيلًا، يومًا سعيدًا
`) } },
{ id: 'l6', t: 'القطار والحافلة', s: 'تذكرة، رصيف، موعد', p: rows(`
Un biglietto per Milano|اون بيليِيتّو پير ميلانو|تذكرة إلى ميلانو
Solo andata|سولو أنداتا|ذهاب فقط
Andata e ritorno|أنداتا إه ريتورنو|ذهاب وعودة
A che ora parte il treno?|أ كيه أورا پارته إيل ترينو|في أي ساعة ينطلق القطار؟
Da quale binario?|دا كواله بيناريو|من أي رصيف؟
Questo autobus va in centro?|كويستو آوتوبوس ڤا إن تشينترو|هل هذه الحافلة تذهب إلى الوسط؟
Dove devo scendere?|دوڤه ديڤو شينديره|أين يجب أن أنزل؟
Dove posso comprare il biglietto?|دوڤه پوسّو كومپراره إيل بيليِيتّو|أين يمكنني شراء التذكرة؟|اختم التذكرة الورقية (convalidare) قبل الركوب، وإلا قد تُغرَّم
Il treno è in ritardo?|إيل ترينو إيه إن ريتاردو|هل القطار متأخر؟
È libero questo posto?|إيه ليبيرو كويستو پوستو|هل هذا المقعد فارغ؟
`), d: { t: 'في شباك التذاكر', l: talk(`
A|Buongiorno, dove deve andare?||صباح الخير، إلى أين تريد الذهاب؟
B|Un biglietto per Milano, per favore|اون بيليِيتّو پير ميلانو، پير فاڤوره|تذكرة إلى ميلانو من فضلك
A|Solo andata o andata e ritorno?||ذهاب فقط أم ذهاب وعودة؟
B|Andata e ritorno. Quanto costa?|أنداتا إه ريتورنو. كوانتو كوستا|ذهاب وعودة. كم السعر؟
A|Venti euro.||عشرون يورو.
B|A che ora parte il treno?|أ كيه أورا پارته إيل ترينو|في أي ساعة ينطلق القطار؟
A|Alle dieci e trenta.||في العاشرة والنصف.
B|Da quale binario?|دا كواله بيناريو|من أي رصيف؟
A|Dal binario quattro. Buon viaggio!||من الرصيف أربعة. رحلة سعيدة!
`) } },
{ id: 'l7', t: 'التسوق', s: 'السوبرماركت والملابس', p: rows(`
Dove trovo il latte?|دوڤه تروڤو إيل لاتّه|أين أجد الحليب؟
Sto solo guardando, grazie|ستو سولو گوارداندو، گراتسيه|أنا أتفرّج فقط، شكرًا
Posso provarlo?|پوسّو پروڤارلو|هل يمكنني تجربته؟|للمؤنث، مثل giacca (سترة): Posso provarla?
Ha una taglia più grande?|آ اونا تاليا پيو گرانده|هل لديك مقاس أكبر؟
È troppo piccolo|إيه تروپّو پيكّولو|إنه صغير جدًا|للمؤنث: troppo piccola
C'è uno sconto?|تشيه اونو سكونتو|هل يوجد تخفيض؟
Lo prendo|لو پريندو|سآخذه
Un sacchetto, per favore|اون ساكّيتّو، پير فاڤوره|كيس من فضلك
Posso avere lo scontrino?|پوسّو أڤيره لو سكونترينو|هل يمكنني أخذ الوصل؟
Vorrei cambiare questo|ڤورّيي كامبياره كويستو|أريد تبديل هذا
`), d: { t: 'في محل ملابس', l: talk(`
A|Buonasera, posso aiutarla?||مساء الخير، هل أساعدك؟
B|Sì, cerco una giacca|سي، تشيركو اونا جاكّا|نعم، أبحث عن سترة
A|Questa costa quaranta euro.||هذه سعرها أربعون يورو.
B|Posso provarla?|پوسّو پروڤارلا|هل يمكنني تجربتها؟
A|Certo! Come le sta?||طبعًا! كيف هي عليك؟
B|È troppo piccola. Ha una taglia più grande?|إيه تروپّو پيكّولا. آ اونا تاليا پيو گرانده|صغيرة جدًا. هل لديك مقاس أكبر؟
A|Sì, ecco qui.||نعم، تفضّل.
B|Perfetto, la prendo|پيرفيتّو، لا پريندو|ممتاز، سآخذها
`) } },
{ id: 'l8', t: 'السكن', s: 'غرفة، إيجار، عقد', p: rows(`
Cerco una stanza in affitto|تشيركو اونا ستانتسا إن أفّيتّو|أبحث عن غرفة للإيجار
Quant'è l'affitto al mese?|كوانتيه لافّيتّو أل ميزه|كم الإيجار في الشهر؟
Le spese sono incluse?|ليه سپيزه سونو إينكلوزه|هل المصاريف مشمولة؟|المصاريف = كهرباء وغاز وماء وعمارة
C'è un contratto regolare?|تشيه اون كونترَاتّو ريگولاره|هل يوجد عقد قانوني؟|لا تدفع مالًا قبل رؤية البيت والعقد
Quando posso vedere la casa?|كواندو پوسّو ڤيديره لا كازا|متى يمكنني رؤية البيت؟
Quant'è la cauzione?|كوانتيه لا كاوتسيونه|كم مبلغ التأمين؟|هو المبلغ الذي يُعاد لك عند الخروج. يسمّيه بعضهم caparra
È ancora disponibile?|إيه أنكورا ديسپونيبيله|هل ما زال متاحًا؟
Il riscaldamento non funziona|إيل ريسكالدامينتو نون فونتسيونا|التدفئة لا تعمل
Non c'è acqua calda|نون تشيه أكّوا كالدا|لا يوجد ماء ساخن
Ho perso le chiavi|أو پيرسو ليه كياڤي|أضعت المفاتيح
`), d: { t: 'تتصل بشأن غرفة', l: talk(`
A|Pronto?||ألو؟
B|Buongiorno, chiamo per la stanza. È ancora disponibile?|بوون جورنو، كيامو پير لا ستانتسا. إيه أنكورا ديسپونيبيله|صباح الخير، أتصل بشأن الغرفة. هل ما زالت متاحة؟
A|Sì, è ancora libera.||نعم، ما زالت فارغة.
B|Quant'è l'affitto al mese?|كوانتيه لافّيتّو أل ميزه|كم الإيجار في الشهر؟
A|Quattrocento euro.||أربعمئة يورو.
B|Le spese sono incluse?|ليه سپيزه سونو إينكلوزه|هل المصاريف مشمولة؟
A|Sì, tutto incluso.||نعم، كل شيء مشمول.
B|Quando posso vedere la casa?|كواندو پوسّو ڤيديره لا كازا|متى يمكنني رؤية البيت؟
A|Domani alle cinque.||غدًا في الخامسة.
B|Va bene, a domani|ڤا بينه، أ دوماني|حسنًا، إلى الغد
`) } },
{ id: 'l9', t: 'العمل', s: 'ابحث، اسأل، وقدّم نفسك', p: rows(`
Cerco lavoro|تشيركو لاڤورو|أبحث عن عمل
Avete bisogno di personale?|أڤيته بيزونيو دي پيرسوناله|هل تحتاجون إلى موظفين؟
Posso lasciare il curriculum?|پوسّو لاشاره إيل كورّيكولوم|هل يمكنني ترك السيرة الذاتية؟
Ho esperienza in questo lavoro|أو إيسپيريينتسا إن كويستو لاڤورو|لدي خبرة في هذا العمل
Posso iniziare subito|پوسّو إينيتسياره سوبيتو|يمكنني البدء فورًا
Qual è l'orario di lavoro?|كواليه لوراريو دي لاڤورو|ما هي ساعات العمل؟
Quant'è la paga?|كوانتيه لا پاگا|كم الأجر؟
C'è un contratto?|تشيه اون كونترَاتّو|هل يوجد عقد؟
Cosa devo fare?|كوزا ديڤو فاره|ماذا يجب أن أفعل؟
Ho finito|أو فينيتو|لقد انتهيت
`), d: { t: 'تسأل عن عمل في مطعم', l: talk(`
A|Buongiorno, mi dica.||صباح الخير، تفضّل.
B|Buongiorno, cerco lavoro. Avete bisogno di personale?|بوون جورنو، تشيركو لاڤورو. أڤيته بيزونيو دي پيرسوناله|صباح الخير، أبحث عن عمل. هل تحتاجون إلى موظفين؟
A|Forse. Ha esperienza?||ربما. هل لديك خبرة؟
B|Sì, ho un po' di esperienza|سي، أو اون پو دي إيسپيريينتسا|نعم، لدي بعض الخبرة
A|Quando può iniziare?||متى يمكنك البدء؟
B|Posso iniziare subito|پوسّو إينيتسياره سوبيتو|يمكنني البدء فورًا
A|Bene. Mi lasci il curriculum.||جيد. اترك لي السيرة الذاتية.
B|Ecco. Grazie mille|إيكّو. گراتسيه ميلّه|تفضّل. شكرًا جزيلًا
`) } },
{ id: 'l10', t: 'المكاتب والأوراق', s: 'الإقامة، الرقم الضريبي، البريد', p: rows(`
Ho un appuntamento|أو اون أپّونتامينتو|لدي موعد
Vorrei prendere un appuntamento|ڤورّيي پرينديره اون أپّونتامينتو|أريد أخذ موعد
Devo rinnovare il permesso di soggiorno|ديڤو رينّوڤاره إيل پيرميسّو دي سوجّورنو|يجب أن أجدّد تصريح الإقامة
Vorrei richiedere il codice fiscale|ڤورّيي ريكييديره إيل كوديتشه فيسكاله|أريد طلب الرقم الضريبي|يُطلب عادةً من مكتب Agenzia delle Entrate مجانًا، وتحتاجه للعمل والسكن والهاتف
Quali documenti servono?|كوالي دوكومينتي سيرڤونو|ما الوثائق المطلوبة؟
Ecco il mio passaporto|إيكّو إيل ميو پاسّاپورتو|تفضّل جواز سفري
Dove devo firmare?|دوڤه ديڤو فيرماره|أين يجب أن أوقّع؟
Può aiutarmi a compilare il modulo?|پوو آيوتارمي أ كومپيلاره إيل مودولو|هل يمكنك مساعدتي في ملء الاستمارة؟
Quanto tempo ci vuole?|كوانتو تيمپو تشي ڤووله|كم من الوقت يستغرق؟
C'è qualcuno che parla arabo?|تشيه كوالكونو كيه پارلا آرابو|هل يوجد أحد يتكلم العربية؟
`), d: { t: 'في مكتب حكومي', l: talk(`
A|Il prossimo! Buongiorno.||التالي! صباح الخير.
B|Buongiorno, vorrei richiedere il codice fiscale|بوون جورنو، ڤورّيي ريكييديره إيل كوديتشه فيسكاله|صباح الخير، أريد طلب الرقم الضريبي
A|Ha un documento?||هل لديك وثيقة هوية؟
B|Sì, ecco il mio passaporto|سي، إيكّو إيل ميو پاسّاپورتو|نعم، تفضّل جواز سفري
A|Deve compilare questo modulo.||يجب أن تملأ هذه الاستمارة.
B|Può aiutarmi, per favore?|پوو آيوتارمي، پير فاڤوره|هل يمكنك مساعدتي من فضلك؟
A|Certo. Firmi qui.||طبعًا. وقّع هنا.
B|Quanto tempo ci vuole?|كوانتو تيمپو تشي ڤووله|كم من الوقت يستغرق؟
A|Cinque minuti.||خمس دقائق.
`) } },
{ id: 'l11', t: 'الطبيب والصيدلية', s: 'اشرح ما يؤلمك', p: rows(`
Non mi sento bene|نون مي سينتو بينه|لا أشعر أنني بخير
Mi fa male la testa|مي فا ماله لا تيستا|رأسي يؤلمني
Mi fa male qui|مي فا ماله كْوِي|يؤلمني هنا
Ho mal di pancia|أو مال دي پانتشا|لدي ألم في البطن
Ho mal di denti|أو مال دي دينتي|لدي ألم في الأسنان
Ho la febbre|أو لا فيبّره|لدي حمّى
Ho la tosse|أو لا توسّه|لدي سعال
Vorrei qualcosa per il dolore|ڤورّيي كوالكوزا پير إيل دولوره|أريد شيئًا للألم
Quante volte al giorno?|كوانته ڤولته أل جورنو|كم مرة في اليوم؟
Sono allergico a questo|سونو ألّيرجيكو أ كويستو|لدي حساسية من هذا|المؤنث: allergica
`), d: { t: 'في الصيدلية', l: talk(`
A|Buonasera, come posso aiutarla?||مساء الخير، كيف أساعدك؟
B|Buonasera, non mi sento bene|بووناسيرا، نون مي سينتو بينه|مساء الخير، لا أشعر أنني بخير
A|Che sintomi ha?||ما الأعراض؟
B|Ho la febbre e mi fa male la testa|أو لا فيبّره إه مي فا ماله لا تيستا|لدي حمّى ورأسي يؤلمني
A|Da quanto tempo?||منذ متى؟
B|Da ieri|دا ييري|منذ أمس
A|È allergico a qualche farmaco?||هل لديك حساسية من دواء ما؟
B|No. Quante volte al giorno?|نو. كوانته ڤولته أل جورنو|لا. كم مرة في اليوم؟
A|Legga il foglietto: qui è scritto tutto.||اقرأ النشرة: كل شيء مكتوب هنا.
`) } },
{ id: 'l12', t: 'الوقت والهاتف', s: 'مواعيد ومكالمات', p: rows(`
Che ore sono?|كيه أوره سونو|كم الساعة؟
Sono le tre e mezza|سونو ليه تريه إه ميدزّا|الساعة الثالثة والنصف
Oggi, domani, ieri|أودجّي، دوماني، ييري|اليوم، غدًا، أمس
Lunedì, martedì, mercoledì|لونيدي، مارتيدي، ميركوليدي|الاثنين، الثلاثاء، الأربعاء
Giovedì, venerdì|جوڤيدي، ڤينيردي|الخميس، الجمعة
Sabato e domenica|ساباتو إه دومينيكا|السبت والأحد
Pronto, chi parla?|پرونتو، كي پارلا|ألو، من يتكلم؟
Posso richiamare più tardi?|پوسّو ريكياماره پيو تاردي|هل يمكنني معاودة الاتصال لاحقًا؟
Ci vediamo domani alle cinque|تشي ڤيديامو دوماني ألّيه تشينكوه|نلتقي غدًا في الخامسة
Arrivo tra dieci minuti|أرّيڤو ترا دييتشي مينوتي|أصل بعد عشر دقائق
`), d: { t: 'تتفق على موعد', l: talk(`
A|Pronto, ciao! Sei libero domani?||ألو، مرحبًا! هل أنت متفرغ غدًا؟
B|Sì, a che ora?|سي، أ كيه أورا|نعم، في أي ساعة؟
A|Alle cinque va bene?||الخامسة مناسبة؟
B|Alle cinque lavoro. Alle sette?|ألّيه تشينكوه لاڤورو. ألّيه سيتّه|في الخامسة أعمل. في السابعة؟
A|Perfetto. Dove ci vediamo?||ممتاز. أين نلتقي؟
B|Ci vediamo in centro, davanti alla stazione|تشي ڤيديامو إن تشينترو، داڤانتي ألّا ستاتسيونه|نلتقي في الوسط، أمام المحطة
A|Va bene, a domani!||حسنًا، إلى الغد!
B|A domani, ciao|أ دوماني، تشاو|إلى الغد، مع السلامة
`) } },
{ id: 'l13', t: 'حديث مع الناس', s: 'كيف تُبقي الحوار مستمرًا', p: rows(`
Che lavoro fai?|كيه لاڤورو فاي|ماذا تعمل؟
Mi piace molto l'Italia|مي پياتشه مولتو ليتاليا|تعجبني إيطاليا كثيرًا
Che bella giornata!|كيه بيلّا جورناتا|يا له من يوم جميل!
Oggi fa freddo|أودجّي فا فريدّو|الجو بارد اليوم
Hai fame?|آي فامه|هل أنت جائع؟
Andiamo a prendere un caffè?|أنديامو أ پرينديره اون كافّيه|هل نذهب لشرب قهوة؟
Sono d'accordo|سونو داكّوردو|أنا موافق
Davvero?|داڤّيرو|حقًا؟
Come si dice in italiano?|كومه سي ديتشه إن إيتاليانو|كيف يقال هذا بالإيطالية؟|أشِر إلى أي شيء واسأل: أفضل طريقة لتعلم الكلمات
Cosa significa?|كوزا سينييفيكا|ماذا يعني هذا؟
`), d: { t: 'تتحدث مع زميل', l: talk(`
A|Ciao! Come stai oggi?||مرحبًا! كيف حالك اليوم؟
B|Bene, grazie, ma oggi fa freddo|بينه، گراتسيه، ما أودجّي فا فريدّو|بخير، شكرًا، لكن الجو بارد اليوم
A|È vero! Ti piace l'Italia?||صحيح! هل تعجبك إيطاليا؟
B|Sì, mi piace molto|سي، مي پياتشه مولتو|نعم، تعجبني كثيرًا
A|E il cibo?||والطعام؟
B|È buonissimo! Andiamo a prendere un caffè?|إيه بوونيسّيمو! أنديامو أ پرينديره اون كافّيه|لذيذ جدًا! هل نذهب لشرب قهوة؟
A|Volentieri! Offro io.||بكل سرور! على حسابي.
B|Davvero? Grazie|داڤّيرو؟ گراتسيه|حقًا؟ شكرًا
`) } },
{ id: 'l14', t: 'أمس وغدًا', s: 'احكِ ما فعلت وما ستفعل', p: rows(`
Ieri ho lavorato|ييري أو لاڤوراتو|أمس عملتُ|القاعدة: ho + الفعل بنهاية ato أو uto أو ito. أما الذهاب والوصول فمع sono
Ho mangiato una pizza|أو مانجاتو اونا پيتسّا|أكلتُ بيتزا
Ho capito|أو كاپيتو|فهمتُ
Non ho capito|نون أو كاپيتو|لم أفهم
Sono andato in centro|سونو أنداتو إن تشينترو|ذهبتُ إلى وسط المدينة|المؤنث: Sono andata
Sono arrivato un mese fa|سونو أرّيڤاتو اون ميزه فا|وصلتُ قبل شهر|المؤنث: arrivata
Domani vado a Roma|دوماني ڤادو أ روما|غدًا أذهب إلى روما|للمستقبل القريب يكفي المضارع مع domani
Stasera resto a casa|ستاسيرا ريستو أ كازا|الليلة أبقى في البيت
La settimana prossima comincio a lavorare|لا سيتّيمانا پروسّيما كومينتشو أ لاڤوراره|الأسبوع القادم أبدأ العمل
Voglio parlare bene italiano|ڤوليو پارلاره بينه إيتاليانو|أريد أن أتكلم الإيطالية جيدًا
`), d: { t: 'يوم الاثنين في العمل', l: talk(`
A|Ciao! Cosa hai fatto ieri?||مرحبًا! ماذا فعلت أمس؟
B|Sono andato in centro e ho mangiato una pizza|سونو أنداتو إن تشينترو إه أو مانجاتو اونا پيتسّا|ذهبت إلى الوسط وأكلت بيتزا
A|Buona! E stasera cosa fai?||لذيذة! وماذا ستفعل الليلة؟
B|Stasera resto a casa e studio italiano|ستاسيرا ريستو أ كازا إه ستوديو إيتاليانو|الليلة أبقى في البيت وأدرس الإيطالية
A|Bravo! Da quanto tempo sei in Italia?||أحسنت! منذ متى أنت في إيطاليا؟
B|Sono arrivato un mese fa|سونو أرّيڤاتو اون ميزه فا|وصلت قبل شهر
A|Solo un mese? Parli benissimo!||شهر واحد فقط؟ تتكلم بشكل رائع!
B|Grazie, voglio parlare bene italiano|گراتسيه، ڤوليو پارلاره بينه إيتاليانو|شكرًا، أريد أن أتكلم الإيطالية جيدًا
`) } }
];

const SOS = rows(`
Aiuto!|آيوتو|النجدة!
Chiamate un'ambulanza!|كياماته اونامبولانتسا|اتصلوا بالإسعاف!
Chiamate la polizia!|كياماته لا پوليتسيا|اتصلوا بالشرطة!
Ho bisogno di un medico|أو بيزونيو دي اون ميديكو|أحتاج إلى طبيب
Sto male|ستو ماله|حالتي سيئة / أنا مريض
Non respiro bene|نون ريسپيرو بينه|لا أتنفس جيدًا
C'è un incendio|تشيه اون إينتشينديو|يوجد حريق
C'è stato un incidente|تشيه ستاتو اون إينتشيدينته|وقع حادث
Mi hanno rubato il telefono|مي آنّو روباتو إيل تيليفونو|سرقوا هاتفي
Ho perso il passaporto|أو پيرسو إيل پاسّاپورتو|أضعت جواز سفري
Mi lasci in pace!|مي لاشي إن پاتشه|دعني وشأني!
Sono in via...|سونو إن ڤيا|أنا في شارع... (قل اسم الشارع)
Parla inglese, francese o arabo?|پارلا إينگليزه، فرانتشيزه أو آرابو|هل تتكلم الإنجليزية أو الفرنسية أو العربية؟
`);

const SOUNDS = [
  ['c + i / e', 'تش', 'Ciao', 'تشاو', 'مرحبًا'], ['ch', 'ك', 'Chiave', 'كياڤه', 'مفتاح'],
  ['g + i / e', 'ج', 'Gelato', 'جيلاتو', 'مثلجات'], ['gh', 'گ (جيم مصرية)', 'Funghi', 'فونگي', 'فطر'],
  ['gn', 'ني مدموجة', 'Bagno', 'بانيو', 'حمّام'], ['gli', 'لي مدموجة', 'Famiglia', 'فاميليا', 'عائلة'],
  ['sc + i / e', 'ش', 'Pesce', 'پيشه', 'سمك'], ['z', 'تس، وأحيانًا دز', 'Pizza', 'پيتسّا', 'بيتزا'],
  ['p', 'پ (انفجار الشفتين بلا صوت)', 'Pane', 'پانه', 'خبز'], ['v', 'ڤ', 'Vino', 'ڤينو', 'نبيذ'],
  ['حرف مكرر', 'شدّة', 'Nonno', 'نونّو', 'جدّ'], ['h', 'لا تُنطق', 'Hotel', 'أوتيل', 'فندق']
];

// بناء الجمل: كل بداية تصلح مع كل نهاية في مجموعتها
const BUILD = [
{ t: 'أفعل شيئًا', a: rows(`
Vorrei|ڤورّيي|أودّ أن
Devo|ديڤو|يجب أن
Posso|پوسّو|يمكنني أن
Non posso|نون پوسّو|لا يمكنني أن
Voglio|ڤوليو|أريد أن
`), b: rows(`
pagare|پاگاره|أدفع
mangiare|مانجاره|آكل
entrare|إينترَاره|أدخل
lavorare|لاڤوراره|أعمل
andare in centro|أنداره إن تشينترو|أذهب إلى الوسط
prenotare un tavolo|پرينوتاره اون تاڤولو|أحجز طاولة
comprare un biglietto|كومپراره اون بيليِيتّو|أشتري تذكرة
parlare con il medico|پارلاره كون إيل ميديكو|أتكلم مع الطبيب
fare una domanda|فاره اونا دوماندا|أطرح سؤالًا
telefonare a casa|تيليفوناره أ كازا|أتصل بالبيت
`) },
{ t: 'أسأل عن مكان', a: rows(`
Dov'è|دوڤيه|أين
Scusi, dov'è|سكوزي، دوڤيه|عذرًا، أين
Cerco|تشيركو|أبحث عن
`), b: rows(`
la stazione|لا ستاتسيونه|المحطة
la fermata dell'autobus|لا فيرماتا ديلّاوتوبوس|موقف الحافلة
il supermercato|إيل سوپيرميركاتو|السوبرماركت
la farmacia|لا فارماتشيا|الصيدلية
l'ospedale|لوسپيداله|المستشفى
la questura|لا كويستورا|مديرية الشرطة (الإقامة)
l'ufficio postale|لوفّيتشو پوستاله|مكتب البريد
la moschea|لا موسكيا|المسجد
`) },
{ t: 'أحتاج / أبحث', a: rows(`
Ho bisogno di|أو بيزونيو دي|أنا بحاجة إلى
Cerco|تشيركو|أبحث عن
Mi serve|مي سيرڤه|أحتاج إلى
`), b: rows(`
una stanza|اونا ستانتسا|غرفة
un lavoro|اون لاڤورو|عمل
un medico|اون ميديكو|طبيب
una SIM italiana|اونا سيم إيتاليانا|شريحة هاتف إيطالية
un'informazione|اونينفورماتسيونه|معلومة
un appuntamento|اون أپّونتامينتو|موعد
una bottiglia d'acqua|اونا بوتّيليا داكّوا|زجاجة ماء
un caricabatterie|اون كاريكاباتّيريه|شاحن
`) }
];
