// The book's copy, exactly as approved in docs/DESIGN.md section 2.
// Each spread: paragraphs (last one is the emphasized closing line) and a
// short description of the plot-essential visual event (for the reading
// edition and assistive technology; the 3D scene itself is aria-hidden).

export const TITLE = ['THE LAST HOUSE', 'ON THE PAGE'];

export const STORY = [
  {
    id: '01',
    heading: 'The parcel',
    paras: [
      'Every Halloween, one house goes missing.',
      'Tonight, it arrived at your door.',
      'There was no address on the parcel. Only a little square window, warm as a sweet in somebody else’s hand.',
      'Something inside knocked three times.',
    ],
    margin: 'Draw the paper upward.',
    visual: 'A small black paper house rises out of a torn parcel. Its single amber window turns toward your light, and a tiny orange sleeve appears behind the door.',
  },
  {
    id: '02',
    heading: 'The boy behind the door',
    paras: [
      'A boy in a pumpkin coat pressed his cheek against the window.',
      '“I’m Nib. I came for sweets. The house kept me.”',
      'His little paper fingers could not reach the edge of the page.',
      '“The Keeper comes at midnight. Help me put the house back together before it does.”',
      'You opened the door. A red stitch appeared across your shadow.',
    ],
    visual: 'A doorway stands up in a teal hall. Nib, a paper boy with a notch in his left sleeve, reaches for the page edge and cannot touch it. A long shadow with window-shaped holes crosses the hall the wrong way. A red stitch is sewn across the reader’s shadow.',
  },
  {
    id: '03',
    heading: 'The street with no backs',
    paras: [
      'Outside, the street stood in a row like birthday cards.',
      'You leaned to look behind it. There was no behind. Only white paper.',
      '“It needs walls,” Nib said. “It gets cold without walls.”',
      'You lifted the houses. In every upstairs window, the same shadow lifted its arms.',
      'Another red stitch joined the first.',
    ],
    visual: 'Three terraced houses fold up like a concertina. Turned around, their backs are blank cream paper. In each upstairs window the same shadow raises its arms.',
  },
  {
    id: '04',
    heading: 'The staircase that breathed',
    paras: [
      'The stairs had been folded flat.',
      '“A little higher,” Nib whispered.',
      'You raised the first step. Six more followed. The banisters spread like ribs, and a warm orange light began to beat between them.',
      'Somewhere above you, a chimney breathed.',
      '“It needs a heart,” said Nib. “Please. Before the Keeper comes.”',
    ],
    visual: 'Seven paper stairs unfold into a tower. Two fans of curved banisters open around them like a ribcage, and an amber paper heart glows at the top.',
  },
  {
    id: '05',
    heading: 'The family of open windows',
    paras: [
      'Seven portraits waited upstairs.',
      'Each showed a child holding a book. Each book showed a house. Each house had a face at its window.',
      'The eighth frame was empty.',
      '“Don’t look at that,” Nib said. But he was already stepping away from it.',
      'In the glass, the Keeper moved whenever you did.',
    ],
    visual: 'A gallery of seven small portraits rises in three ranks. An eighth, empty oval frame tips forward; inside it a pair of shutters moves whenever your light moves, then opens.',
  },
  {
    id: '06',
    heading: 'The last piece',
    paras: [
      'At the back door, the whole house shook.',
      '“One last fold,” Nib said. “Hold it open, and I can go home.”',
      'You lifted the roof. The walls stood straight. The red stitches pulled tight around the doorway.',
      'Nib slipped through the light.',
      'For the first time, his shadow followed him.',
    ],
    visual: 'A roof rises and two walls swing in to make a doorway onto a dawn street. Nib walks through it, and for the first time a shadow follows him.',
  },
  {
    id: '07',
    heading: 'Who the Keeper was',
    paras: [
      'You tried to follow.',
      'The doorway did not move nearer. It moved with you.',
      'Outside, Nib turned. His coat was cloth now. The notch in its sleeve had become a neat little tear.',
      '“I’m sorry,” he said. “The house always needs someone to hold it open.”',
      'You had not been running from the Keeper.',
      'You had been making room for it to leave.',
    ],
    visual: 'The book falls away and the house closes around your view: its walls and roof frame the screen and move with you. Outside, Nib stands in a real cloth coat and looks back.',
  },
  {
    id: '08',
    heading: 'A very warm window',
    paras: [
      'By morning, the street was ordinary again.',
      'At its end stood one new house, with a red seam down the middle and a very warm window.',
      'A child stopped at the gate.',
      'You tried to shout, DON’T OPEN IT.',
      'From somewhere deep inside you came three small knocks.',
      'The child smiled. “Trick or treat?”',
    ],
    margin: 'Turn back. The clues were there.',
    visual: 'The little house from the first page stands at the end of an ordinary street, its window following your light. A new child in a cat-ear hood stops at the gate, and the house knocks three times.',
  },
];
