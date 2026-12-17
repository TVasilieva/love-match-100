import { getClassicMeaning } from '../constants/meanings';

type Copy = { label: string; text: string };
type Pack = {
  zero: Copy;
  fallback: Copy;
  classic: Record<string, Copy>;
  extra: Record<string, string>;
};

const ru: Pack = {
  zero: {
    label: 'Взаимность',
    text: 'Все цифры сошлись. Такой исход часто читают как полный отклик чувств.',
  },
  fallback: { label: 'Ответ', text: 'Значение для этого числа не найдено.' },
  classic: {
    '1': {
      label: 'Любит',
      text: 'Вы нравитесь загаданному человеку. Шансы на отношения хорошие: чуть смелости, и всё сдвинется.',
    },
    '2': {
      label: 'Ревнует',
      text: 'Чувства есть, но ревность мешает. Не давайте лишних поводов и говорите спокойно.',
    },
    '3': {
      label: 'Искра',
      text: 'Между вами проскочила искра. Будьте смелее: из этого может вырасти серьёзное.',
    },
    '4': {
      label: 'Симпатия',
      text: 'Вы симпатичны, но ревность может всё испортить. Держите тон мягким.',
    },
    '5': {
      label: 'Дружба',
      text: 'Пока это дружба. Серьёзных отношений здесь ещё нет. Не давите.',
    },
    '6': {
      label: 'Интерес',
      text: 'Человек вас ещё плохо знает и не против узнать ближе. Сделайте шаг.',
    },
    '7': {
      label: 'Первый шаг',
      text: 'Интерес уже есть. Осталось, чтобы кто-то из вас сделал первый шаг.',
    },
    '8': {
      label: 'Разговор',
      text: 'Есть недосказанность или обида. Честный разговор здесь важнее намёков.',
    },
    '9': {
      label: 'Пара',
      text: 'Это ваш человек. Можно стать прекрасной парой. Не упустите момент.',
    },
  },
  extra: {
    '1': 'Вместе может быть скучно.',
    '2': 'Вы будете парой.',
    '3': 'Сердце уже занято.',
    '4': 'Влюблённости нет.',
    '5': 'Вы нравитесь и вас ценят.',
    '6': 'Нравится кто-то другой.',
    '7': 'Ревнует.',
    '8': 'Впереди дорога или перемена.',
    '9': 'Возможна разлука.',
    '11': 'Скоро встреча.',
    '12': 'Серьёзный разговор.',
    '13': 'К свадьбе.',
    '14': 'Любит.',
    '15': 'Скучает и вспоминает.',
    '16': 'Равнодушие.',
  },
};

const uk: Pack = {
  zero: {
    label: 'Взаємність',
    text: 'Усі цифри зійшлися. Такий підсумок часто читають як повний відгук почуттів.',
  },
  fallback: { label: 'Відповідь', text: 'Значення для цього числа немає.' },
  classic: {
    '1': {
      label: 'Любить',
      text: 'Ви подобаєтесь загаданій людині. Шанси на стосунки добрі: трохи сміливості, і все зрушить.',
    },
    '2': {
      label: 'Ревнує',
      text: 'Почуття є, але ревнощі заважають. Не давайте зайвих приводів і говоріть спокійно.',
    },
    '3': {
      label: 'Іскра',
      text: 'Між вами проскочила іскра. Будьте сміливіші: з цього може вирости серйозне.',
    },
    '4': {
      label: 'Симпатія',
      text: 'Ви симпатичні, але ревнощі можуть усе зіпсувати. Тримайте тон м’яким.',
    },
    '5': {
      label: 'Дружба',
      text: 'Поки це дружба. Серйозних стосунків тут ще немає. Не тисніть.',
    },
    '6': {
      label: 'Інтерес',
      text: 'Людина вас ще погано знає і не проти дізнатися ближче. Зробіть крок.',
    },
    '7': {
      label: 'Перший крок',
      text: 'Інтерес уже є. Лишилось, щоб хтось із вас зробив перший крок.',
    },
    '8': {
      label: 'Розмова',
      text: 'Є недомовленість або образа. Чесна розмова тут важливіша за натяки.',
    },
    '9': {
      label: 'Пара',
      text: 'Це ваша людина. Можна стати чудовою парою. Не проґавте момент.',
    },
  },
  extra: {
    '1': 'Разом може бути нудно.',
    '2': 'Ви будете парою.',
    '3': 'Серце вже зайняте.',
    '4': 'Закоханості немає.',
    '5': 'Ви подобаєтесь, і вас цінують.',
    '6': 'Подобається хтось інший.',
    '7': 'Ревнує.',
    '8': 'Попереду дорога або зміна.',
    '9': 'Можлива розлука.',
    '11': 'Скоро зустріч.',
    '12': 'Серйозна розмова.',
    '13': 'До весілля.',
    '14': 'Любить.',
    '15': 'Сумує і згадує.',
    '16': 'Байдужість.',
  },
};

const en: Pack = {
  zero: {
    label: 'Mutual',
    text: 'Every digit came together. This outcome is often read as a full answer of feeling.',
  },
  fallback: { label: 'Answer', text: 'No meaning is listed for this number.' },
  classic: {
    '1': {
      label: 'Loves',
      text: 'They like you. The chances are good: a little courage, and things will move.',
    },
    '2': {
      label: 'Jealous',
      text: 'The feelings are there, but jealousy gets in the way. Don’t give extra reasons, and speak calmly.',
    },
    '3': {
      label: 'Spark',
      text: 'A spark jumped between you. Be braver: this can grow into something serious.',
    },
    '4': {
      label: 'Affection',
      text: 'They like you, but jealousy can spoil it. Keep your tone soft.',
    },
    '5': {
      label: 'Friendship',
      text: 'This is friendship for now. There is no serious relationship yet. Don’t push.',
    },
    '6': {
      label: 'Interest',
      text: 'They don’t know you well yet and wouldn’t mind getting closer. Take a step.',
    },
    '7': {
      label: 'First step',
      text: 'The interest is already there. Someone still has to make the first move.',
    },
    '8': {
      label: 'Talk',
      text: 'Something was left unsaid, or there is a hurt. An honest talk matters more than hints.',
    },
    '9': {
      label: 'A pair',
      text: 'This is your person. You can be a wonderful couple. Don’t miss the moment.',
    },
  },
  extra: {
    '1': 'Together might feel dull.',
    '2': 'You will be a couple.',
    '3': 'The heart is already taken.',
    '4': 'There is no crush.',
    '5': 'They like you and value you.',
    '6': 'They like someone else.',
    '7': 'Jealous.',
    '8': 'A road or a change is ahead.',
    '9': 'A parting is possible.',
    '11': 'A meeting soon.',
    '12': 'A serious talk.',
    '13': 'Toward a wedding.',
    '14': 'Loves.',
    '15': 'Misses you and remembers.',
    '16': 'Indifference.',
  },
};

const es: Pack = {
  zero: {
    label: 'Correspondido',
    text: 'Todas las cifras coincidieron. Este resultado suele leerse como una respuesta plena del sentimiento.',
  },
  fallback: { label: 'Respuesta', text: 'No hay un significado para este número.' },
  classic: {
    '1': {
      label: 'Quiere',
      text: 'Le gustas a esa persona. Hay buenas posibilidades: un poco de valor, y todo se mueve.',
    },
    '2': {
      label: 'Celos',
      text: 'Hay sentimientos, pero los celos estorban. No des motivos de más y habla con calma.',
    },
    '3': {
      label: 'Chispa',
      text: 'Saltó una chispa entre ustedes. Sé más valiente: de aquí puede nacer algo serio.',
    },
    '4': {
      label: 'Simpatía',
      text: 'Le caes bien, pero los celos pueden estropearlo. Mantén un tono suave.',
    },
    '5': {
      label: 'Amistad',
      text: 'Por ahora es amistad. Aquí todavía no hay una relación seria. No presiones.',
    },
    '6': {
      label: 'Interés',
      text: 'Aún no te conoce bien y no le importaría acercarse. Da un paso.',
    },
    '7': {
      label: 'Primer paso',
      text: 'El interés ya está. Falta que uno de los dos dé el primer paso.',
    },
    '8': {
      label: 'Conversación',
      text: 'Quedó algo sin decir, o hay un dolor. Una charla honesta importa más que las indirectas.',
    },
    '9': {
      label: 'Pareja',
      text: 'Es tu persona. Pueden ser una pareja hermosa. No dejes pasar el momento.',
    },
  },
  extra: {
    '1': 'Juntos puede haber aburrimiento.',
    '2': 'Serán pareja.',
    '3': 'El corazón ya está ocupado.',
    '4': 'No hay enamoramiento.',
    '5': 'Le gustas y te valora.',
    '6': 'Le gusta otra persona.',
    '7': 'Celos.',
    '8': 'Hay un camino o un cambio por delante.',
    '9': 'Puede haber una separación.',
    '11': 'Pronto un encuentro.',
    '12': 'Una conversación seria.',
    '13': 'Hacia la boda.',
    '14': 'Quiere.',
    '15': 'Extraña y recuerda.',
    '16': 'Indiferencia.',
  },
};

const zh: Pack = {
  zero: { label: '两心相应', text: '数字全都对上了。这个结果常被读成感情的完整回应。' },
  fallback: { label: '答案', text: '这个数字没有对应的含义。' },
  classic: {
    '1': { label: '喜欢', text: '对方喜欢你。关系有机会：再勇敢一点，事情就会动起来。' },
    '2': { label: '吃醋', text: '感情是有的，但嫉妒挡着路。少给借口，说话放轻。' },
    '3': { label: '火花', text: '你们之间擦出了火花。大胆一点，这可以长成认真的事。' },
    '4': { label: '好感', text: '对方对你有好感，但嫉妒可能毁掉它。语气放软。' },
    '5': { label: '友谊', text: '目前是友谊。这里还没有认真的关系。别催。' },
    '6': { label: '兴趣', text: '对方还不太了解你，也愿意再靠近。你先走一步。' },
    '7': { label: '第一步', text: '兴趣已经有了。还差你们其中一个先开口。' },
    '8': { label: '谈话', text: '有没说完的话，或是委屈。诚实的谈话比暗示重要。' },
    '9': { label: '一对', text: '这就是你的人。你们可以成为很好的一对。别错过。' },
  },
  extra: {
    '1': '在一起也许会无聊。',
    '2': '你们会成为一对。',
    '3': '心里已经有人。',
    '4': '没有心动。',
    '5': '喜欢你，也珍惜你。',
    '6': '喜欢的是别人。',
    '7': '吃醋。',
    '8': '前面有路，或是变化。',
    '9': '可能会分开。',
    '11': '很快会见面。',
    '12': '一次认真的谈话。',
    '13': '走向婚礼。',
    '14': '喜欢。',
    '15': '想念，也记得。',
    '16': '冷淡。',
  },
};

const ja: Pack = {
  zero: {
    label: '両想い',
    text: '数字がすべて揃いました。この結果は、気持ちがまっすぐに応えたサインとして読まれることが多いです。',
  },
  fallback: { label: '答え', text: 'この数字の意味はありません。' },
  classic: {
    '1': {
      label: '好き',
      text: '相手はあなたが好きです。関係のチャンスはあります。少し勇気を出せば動き出します。',
    },
    '2': {
      label: 'やきもち',
      text: '気持ちはあるのに、やきもちが邪魔をします。余計な理由を作らず、穏やかに話して。',
    },
    '3': {
      label: '火花',
      text: '二人の間に火花が走りました。勇気を出して。ここから本気の関係になることがあります。',
    },
    '4': {
      label: '好意',
      text: '好かれていますが、やきもちが台無しにすることがあります。口調はやわらかく。',
    },
    '5': {
      label: '友情',
      text: '今は友情です。まだ本気の関係ではありません。急かさないで。',
    },
    '6': {
      label: '興味',
      text: '相手はまだあなたをよく知らず、近づいて知るのは嫌ではないようです。一歩踏み出して。',
    },
    '7': {
      label: '最初の一歩',
      text: '興味はもうあります。あとはどちらかが最初の一歩を出すだけです。',
    },
    '8': {
      label: '会話',
      text: '言い残したことや、小さな傷があります。ヒントより、正直な会話が大切です。',
    },
    '9': {
      label: 'ふたり',
      text: 'この人です。素敵な二人になれます。この瞬間を逃さないで。',
    },
  },
  extra: {
    '1': '一緒にいると退屈かもしれません。',
    '2': '二人はカップルになります。',
    '3': '心はもう埋まっています。',
    '4': '恋心はありません。',
    '5': '好きで、大切にされています。',
    '6': '好きなのは別の人です。',
    '7': 'やきもち。',
    '8': 'この先に道か、変化があります。',
    '9': '別れがあるかもしれません。',
    '11': 'もうすぐ会えます。',
    '12': '真剣な会話。',
    '13': '結婚へ向かいます。',
    '14': '好き。',
    '15': '恋しくて、思い出しています。',
    '16': '無関心。',
  },
};

const ko: Pack = {
  zero: {
    label: '서로',
    text: '숫자가 모두 맞았습니다. 이 결과는 마음이 온전히 응답한 뜻으로 자주 읽힙니다.',
  },
  fallback: { label: '답', text: '이 숫자의 뜻은 없습니다.' },
  classic: {
    '1': {
      label: '좋아함',
      text: '상대는 당신을 좋아합니다. 관계의 가능성은 좋아요. 조금만 용기 내면 움직입니다.',
    },
    '2': {
      label: '질투',
      text: '마음은 있는데 질투가 방해합니다. 괜한 빌미를 주지 말고 차분히 말하세요.',
    },
    '3': {
      label: '불꽃',
      text: '둘 사이에 불꽃이 튀었습니다. 더 용기 내 보세요. 진지한 사이로 자랄 수 있어요.',
    },
    '4': {
      label: '호감',
      text: '호감은 있지만 질투가 망칠 수 있어요. 말투는 부드럽게.',
    },
    '5': {
      label: '우정',
      text: '아직은 우정입니다. 진지한 관계는 아직 없어요. 밀어붙이지 마세요.',
    },
    '6': {
      label: '관심',
      text: '상대는 아직 당신을 잘 모르고, 더 알아가는 것도 괜찮습니다. 한 걸음 내디뎌 보세요.',
    },
    '7': {
      label: '첫걸음',
      text: '관심은 이미 있어요. 둘 중 누군가가 먼저 나서면 됩니다.',
    },
    '8': {
      label: '대화',
      text: '못다 한 말이나 서운함이 있습니다. 눈치보다 솔직한 대화가 중요해요.',
    },
    '9': {
      label: '한 쌍',
      text: '이 사람입니다. 좋은 한 쌍이 될 수 있어요. 이 순간을 놓치지 마세요.',
    },
  },
  extra: {
    '1': '함께면 심심할 수 있어요.',
    '2': '두 사람은 커플이 됩니다.',
    '3': '마음은 이미 차 있어요.',
    '4': '설렘은 없습니다.',
    '5': '좋아하고, 아껴 줍니다.',
    '6': '좋아하는 사람은 다른 이입니다.',
    '7': '질투.',
    '8': '앞에 길이나 변화가 있습니다.',
    '9': '이별이 있을 수 있어요.',
    '11': '곧 만납니다.',
    '12': '진지한 대화.',
    '13': '결혼으로 향합니다.',
    '14': '좋아함.',
    '15': '그리워하고 기억합니다.',
    '16': '무심함.',
  },
};

const packs: Record<string, Pack> = { ru, uk, en, es, zh, ja, ko };

export type FortuneCopy = Copy & { extra?: string };

export function fortuneMeaning(language: string, count: number): FortuneCopy {
  const code = language.slice(0, 2).toLowerCase();
  const pack = packs[code] ?? ru;
  const classic = getClassicMeaning(count);
  let copy: Copy;
  if (count === 0) {
    copy = pack.zero;
  } else if (classic.numbers.includes(count)) {
    copy = pack.classic[String(classic.numbers[0])] ?? pack.fallback;
  } else {
    copy = pack.fallback;
  }
  const extra = pack.extra[String(count)];
  return extra ? { ...copy, extra } : copy;
}
