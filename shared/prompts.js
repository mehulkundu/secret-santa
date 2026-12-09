export const MIN_PICKS = 5;
// A hint, not an essay: the Santa is meant to do the thinking.
export const OWN_MAX = 3;
export const OWN_WORDS = 3;

// Tapping is easier than describing yourself. Everything here is optional.
// Options are stored as these plain labels; the emojis below are only for show.
export const CATEGORIES = [
  { key: 'in', title: 'A night in', options: ['Films', 'Web series', 'Reading', 'Cooking', 'Baking', 'Board games', 'Video games', 'Puzzles', 'Long phone calls', 'An early night', 'Tidying and rearranging', 'Podcasts', 'Reels and memes', 'Bed rotting', 'Self-care night'] },
  { key: 'out', title: 'A day out', options: ['Cafés', 'Street food', 'Long drives', 'Trekking', 'Beaches', 'Mountains', 'Concerts', 'Theatre', 'Museums', 'Bookshops', 'Flea markets', 'Parties', 'Raves', 'Café hopping', 'Comedy shows', 'Thrifting'] },
  { key: 'music', title: 'Music', options: ['Bollywood', 'Old Hindi songs', 'Indie', 'Pop', 'Rock', 'Hip hop', 'Electronic', 'Indian classical', 'Western classical', 'Jazz', 'Devotional', 'Ghazals', 'K-pop', 'Regional', 'House and techno', 'Desi hip hop', 'Punjabi', 'Lo-fi'] },
  { key: 'watch', title: 'Films and stories', options: ['Comedy', 'Romance', 'Thrillers', 'Horror', 'Sci-fi', 'Fantasy', 'Anime', 'Documentaries', 'True crime', 'History', 'Poetry', 'Comics', 'K-dramas', 'Reality TV', 'Comfort rewatches'] },
  { key: 'make', title: 'Hobbies', options: ['Art and sketching', 'Photography', 'Writing', 'Journaling', 'Gardening', 'Pottery', 'Knitting and craft', 'Playing music', 'Dancing', 'DIY and fixing', 'Tech and gadgets', 'Collecting things', 'Making reels', 'DJing', 'Fits and fashion', 'Skincare', 'Crochet', 'Digital art'] },
  { key: 'move', title: 'Sport and movement', options: ['Cricket', 'Football', 'Badminton', 'Running', 'Cycling', 'Swimming', 'Gym', 'Yoga', 'Chess', 'Run clubs', 'Pickleball', 'Padel', 'Bouldering', 'Pilates'] },
  { key: 'drink', title: 'Food and drink', options: ['Chai', 'Filter coffee', 'Coffee', 'Chocolate', 'Mithai', 'Spicy food', 'Something salty', 'Fruit', 'Vegetarian', 'Vegan', 'Jain food', 'Eats everything', 'Matcha', 'Boba', 'Iced coffee', 'Korean food', 'High protein'] },
  { key: 'believe', title: 'Beliefs and practices', options: ['Faith and prayer', 'Spirituality', 'Meditation', 'Astrology', 'Tarot', 'Living with less', 'Caring for the planet', 'Animal welfare', 'Volunteering', 'Festivals with family', 'Manifesting', 'Therapy and self-care'] },
  { key: 'person', title: 'People say I am', options: ['Calm', 'Chatty', 'Funny', 'Sentimental', 'Practical', 'Curious', 'Organised', 'Messy', 'A homebody', 'Adventurous', 'A night owl', 'A morning person', 'A yapper', 'Always has the tea', 'The main character', 'Chronically online', 'Always on aux', 'Golden retriever energy', 'Black cat energy', 'Orange cat energy', 'The group chat memer', 'The mom friend', 'The therapist friend', 'Always on a side quest', 'Knows a guy for everything'] },
  { key: 'love', title: 'Gifts that make me happy', options: ['Handmade', 'Something useful', 'Something sentimental', 'An experience together', 'Food to share', 'A handwritten letter', 'A complete surprise', 'Second-hand finds', 'Something living', 'Something aesthetic', 'Fandom merch'] },
  { key: 'avoid', title: 'Please don’t get me', options: ['Sweets', 'Perfume', 'Candles', 'Clothes', 'Showpieces', 'Mugs', 'Plants', 'Alcohol', 'Leather', 'Anything with nuts'] },
];

// What the group can say about each other. Kind words only, and no free text,
// so nobody can use this to be mean.
export const WORDS_MAX = 3;
export const WORDS = [
  'Funny', 'Warm', 'Calm', 'Thoughtful', 'Curious', 'Creative', 'Generous', 'A great listener', 'Always hungry',
  'The planner', 'The storyteller', 'Quietly brilliant', 'Full of energy', 'Sentimental', 'Practical', 'Adventurous',
  'Always cold', 'Chai powered', 'The one who remembers birthdays', 'Secretly competitive',
  // Gen Z, still kind: teasing that lands as a compliment.
  'Main character energy', 'Spills the tea', 'Certified yapper', 'Always on aux', 'Golden retriever energy', 'Black cat energy', 'Orange cat energy', 'Chronically online',
  'The group chat memer', 'The hype person', 'Lowkey iconic', 'Unbothered', 'Has rizz', 'Gym rat',
  'The mom friend', 'The therapist friend', 'Always on a side quest', 'Knows a guy for everything', 'Has the best lore', 'Aura farmer',
];

const pairs = `
A night in=🛋️|Films=🎬|Web series=📺|Reading=📚|Cooking=🍳|Baking=🧁|Board games=🎲|Video games=🎮|Puzzles=🧩|Long phone calls=📞|An early night=😴|Tidying and rearranging=🧹
A day out=🚶|Cafés=☕|Street food=🌮|Long drives=🚗|Trekking=🥾|Beaches=🏖️|Mountains=🏔️|Concerts=🎤|Theatre=🎭|Museums=🏛️|Bookshops=📖|Flea markets=🛍️|Parties=🎉
Music=🎵|Bollywood=💃|Old Hindi songs=📻|Indie=🎸|Pop=🎧|Rock=🤘|Hip hop=🧢|Electronic=🎛️|Indian classical=🎶|Western classical=🎻|Jazz=🎷|Devotional=🔔|Ghazals=🌙|K-pop=💜|Regional=🥁
Films and stories=🍿|Comedy=😂|Romance=💕|Thrillers=🔪|Horror=👻|Sci-fi=🚀|Fantasy=🐉|Anime=🌸|Documentaries=🌍|True crime=🕵️|History=📜|Poetry=✒️|Comics=💥
Hobbies=🎨|Art and sketching=✏️|Photography=📷|Writing=📝|Journaling=📔|Gardening=🌱|Pottery=🏺|Knitting and craft=🧶|Playing music=🎹|Dancing=🕺|DIY and fixing=🔧|Tech and gadgets=💻|Collecting things=🗃️
Sport and movement=🏃|Cricket=🏏|Football=⚽|Badminton=🏸|Running=👟|Cycling=🚲|Swimming=🏊|Gym=🏋️|Yoga=🧘|Chess=♟️
Food and drink=🍽️|Chai=🍵|Filter coffee=☕|Coffee=☕|Chocolate=🍫|Mithai=🍬|Spicy food=🌶️|Something salty=🥨|Fruit=🥭|Vegetarian=🥗|Vegan=🥦|Jain food=🥣|Eats everything=😋
Beliefs and practices=🕊️|Faith and prayer=🙏|Spirituality=✨|Meditation=🧘|Astrology=♈|Tarot=🔮|Living with less=🎒|Caring for the planet=♻️|Animal welfare=🐾|Volunteering=🤝|Festivals with family=🎆
People say I am=🙂|Calm=😌|Chatty=💬|Funny=😄|Sentimental=🥺|Practical=🧰|Curious=🔍|Organised=🗂️|Messy=🌀|A homebody=🏠|Adventurous=🧭|A night owl=🦉|A morning person=🌅
Gifts that make me happy=🎁|Handmade=🧵|Something useful=🛠️|Something sentimental=💝|An experience together=🎟️|Food to share=🍰|A handwritten letter=💌|A complete surprise=🎊|Second-hand finds=🕰️|Something living=🌿
Please don’t get me=🙅|Sweets=🍭|Perfume=🧴|Candles=🕯️|Clothes=👕|Showpieces=🖼️|Mugs=🥤|Plants=🌵|Alcohol=🍷|Leather=👜|Anything with nuts=🥜
Warm=🤗|Thoughtful=💭|Creative=🎨|Generous=💛|A great listener=👂|Always hungry=🍕|The planner=📅|The storyteller=🗣️|Quietly brilliant=💡|Full of energy=⚡|Always cold=🥶|Chai powered=🍵|The one who remembers birthdays=🎂|Secretly competitive=🏆
Podcasts=🎙️|Reels and memes=📱|Bed rotting=🛌|Self-care night=🧖
Raves=🪩|Café hopping=🧁|Comedy shows=🤣|Thrifting=🧥
House and techno=🔊|Desi hip hop=🎤|Punjabi=🔥|Lo-fi=🌧️
K-dramas=🫰|Reality TV=🌹|Comfort rewatches=🔁
Making reels=🤳|DJing=🎚️|Fits and fashion=👗|Skincare=🫧|Crochet=🧶|Digital art=🖌️
Run clubs=🏅|Pickleball=🏓|Padel=🎾|Bouldering=🧗|Pilates=🤸
Matcha=🍵|Boba=🧋|Iced coffee=🧊|Korean food=🍜|High protein=💪
Manifesting=🌠|Therapy and self-care=🫶
A yapper=🗣️|Always has the tea=🫖|The main character=🌟|Chronically online=📱|Always on aux=🎧|Golden retriever energy=🐶|The group chat memer=🤪
Something aesthetic=🪞|Fandom merch=🧸
Main character energy=🌟|Spills the tea=🫖|Certified yapper=🗣️|The hype person=📣|Lowkey iconic=💅|Unbothered=😎|Has rizz=😏|Gym rat=🏋️
Black cat energy=🐈‍⬛|Orange cat energy=🐈|The mom friend=🧺|The therapist friend=🛋️|Always on a side quest=🗺️|Knows a guy for everything=🔌|Has the best lore=📖|Aura farmer=🕶️
`;
export const EMOJI = Object.fromEntries(pairs.trim().split(/[\n|]/).map((p) => p.split('=')));

// The season. The site closes at midnight (India) as 10 January starts, and deletes everything.
export const CLOSES = '2027-01-10';
export const LAST_DAY = '2027-01-09';
export const REPO = 'https://github.com/mehulkundu/secret-santa';
