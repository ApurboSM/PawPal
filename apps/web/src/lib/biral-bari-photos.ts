/**
 * Photos of Biral Bari (AniRBan Trust's sanctuary) and Robbie Bobbie Cat Café,
 * taken from their public Google Maps listings and reviews and self-hosted in
 * /public/biral-bari. `credit` is whoever uploaded the photo to Maps: the trust
 * and the café posted their own; the rest are visitors' photos of Biral Bari,
 * used at the trust's direction and credited on every page that shows them.
 */
export type PhotoKind = "cat" | "sanctuary" | "cafe" | "building";

export interface BiralBariPhoto {
  src: string;
  alt: string;
  credit: string;
  kind: PhotoKind;
  /** Intrinsic size, so the browser reserves the box before the file arrives. */
  width: number;
  height: number;
}

const photo = (
  file: string,
  alt: string,
  credit: string,
  kind: PhotoKind,
  width: number,
  height: number,
): BiralBariPhoto => ({ src: `/biral-bari/${file}`, alt, credit, kind, width, height });

const TRUST = "AniRBan Trust";
const CAFE = "Robbie Bobbie Cat Café";
const ARIF = "Arif Uddin";
const AIYAZ = "Aiyaz";
const VISITOR = "a visitor, via Google Maps";

/** The lit "বিড়াল বাড়ি — A Project of Anirban Trust" sign, at night. */
export const SIGN_PHOTO = photo(
  "sign-night.webp",
  "The backlit Biral Bari sign glowing on a brick wall at night, reading 'A Project of Anirban Trust'",
  "Faisal Khan (Khanssaheb Vlogs)",
  "building",
  1200,
  1600,
);

export const BIRAL_BARI_PHOTOS: BiralBariPhoto[] = [
  photo("cafe-03.webp", "The Biral Bari sanctuary room, with dozens of rescued cats lounging on rugs and cushions", "Lek NT", "sanctuary", 4080, 3072),
  photo("trust-01.jpg", "A black-and-white kitten perched on a carved wooden chair", TRUST, "cat", 1200, 1600),
  photo("trust-06.jpg", "A slender tabby cat sitting in a warm-lit corner, looking up", TRUST, "cat", 2048, 1536),
  photo("trust-02.jpg", "A small white kitten crouched on a mustard rug", TRUST, "cat", 1200, 1600),
  photo("trust-07.jpg", "A calico cat recovering from an eye injury, resting in a basket", TRUST, "cat", 960, 1280),
  photo("trust-08.jpg", "A tabby kitten peering curiously right up to the camera", TRUST, "cat", 1200, 1600),
  photo("cafe-07.webp", "Cats roaming the sanctuary floor at night among cat houses, rugs and visitors", "rayhanul amin Nafis", "sanctuary", 4032, 3024),
  photo("trust-04.jpg", "A ginger-and-white cat settling into a recovery pen", TRUST, "cat", 960, 1280),
  photo("trust-05.jpg", "A tiny black-and-white kitten lying on a tiled floor", TRUST, "cat", 1052, 1600),
  photo("trust-09.jpg", "A tabby-and-white kitten with clouded eyes, sitting on a dark blanket", TRUST, "cat", 960, 1280),
  photo("trust-03.jpg", "A rescued black-and-white cat with a healing nose, safe in a recovery pen", TRUST, "cat", 960, 1280),

  // Visitors' photos from their Google Maps reviews of the café.
  photo("review-arif-12.webp", "A heap of cats of every colour napping together on a round blue cushion", ARIF, "sanctuary", 750, 1000),
  photo("review-aiyaz-12.webp", "A tuxedo cat stretching up the window screen to look outside", AIYAZ, "cat", 750, 1000),
  photo("review-arif-18.webp", "A calico cat resting on top of a sisal scratching post", ARIF, "cat", 750, 1000),
  photo("review-aiyaz-10.webp", "A black-and-white cat sitting alert in front of a painted cat mural", AIYAZ, "cat", 750, 1000),
  photo("review-arif-07.webp", "The long sanctuary hall upstairs, with cat houses along the walls and cats piled on a cushion", ARIF, "sanctuary", 750, 1000),
  photo("review-arif-20.webp", "A ginger cat curled up asleep on a bright blue shelf", ARIF, "cat", 750, 1000),
  photo("review-aiyaz-06.webp", "Two cats sharing a brick ledge, one leaning in to nuzzle the other", AIYAZ, "cat", 562, 1000),
  photo("review-arif-08.webp", "A white cat with grey ears looking straight at the camera by the window", ARIF, "cat", 750, 1000),
  photo("review-arif-15.webp", "Dozens of cats curled up together on a patterned rug", ARIF, "sanctuary", 750, 1000),
  photo("review-aiyaz-07.webp", "A tabby cat hiding among bamboo in a tall black planter", AIYAZ, "cat", 750, 1000),
  photo("review-arif-17.webp", "A ginger cat curled into a ball on the top platform of a cat tree", ARIF, "cat", 750, 1000),
  photo("review-arif-09.webp", "Cats dozing in a row on a cushioned window bench", ARIF, "cat", 750, 1000),
  photo("review-aiyaz-09.webp", "A black cat sitting on the café floor, looking over its shoulder", AIYAZ, "cat", 750, 1000),
  photo("review-arif-19.webp", "A calico cat peering out from beside a scratching post", ARIF, "cat", 750, 1000),
  photo("review-arif-11.webp", "Cats sleeping in a pile among wooden cat houses and a little ramp", ARIF, "sanctuary", 750, 1000),
  photo("review-aiyaz-08.webp", "A black-and-white cat peeking out from behind a bamboo planter", AIYAZ, "cat", 750, 1000),
  photo("review-arif-14.webp", "A ginger cat lounging on the window bench beside its sleeping friends", ARIF, "cat", 750, 1000),
  photo("review-arif-06.webp", "Cats gathered on a blue cushion in the sanctuary's open hall", ARIF, "sanctuary", 750, 1000),
  photo("review-arif-05.webp", "The sanctuary's screened enclosure, seen from the rooftop, with cats on the shelves inside", ARIF, "sanctuary", 750, 1000),

  // From the café's full Google Maps gallery. shortcut: credited generically —
  // these were collected while signed out, when Maps hides each photo's
  // uploader; swap in names if the gallery is re-read signed in.
  photo("gallery-215.webp", "A ginger cat and a white cat asleep with their heads pressed together", VISITOR, "cat", 1000, 830),
  photo("gallery-362.webp", "A crowd of cats gathered on the sanctuary floor, all looking the same way", VISITOR, "sanctuary", 750, 1000),
  photo("gallery-339.webp", "A sleek black cat lounging on the platform of a cat tree", VISITOR, "cat", 750, 1000),
  photo("gallery-511.webp", "A fluffy white cat curled up asleep on a woven mat", VISITOR, "cat", 1000, 750),
  photo("gallery-295.webp", "A ginger cat stretched out upside down on a braided rug", VISITOR, "cat", 562, 1000),
  photo("gallery-519.webp", "Six cats snoozing in a heap on a yellow cushion", VISITOR, "sanctuary", 1000, 751),
  photo("gallery-131.webp", "A tabby cat sitting on a wall shelf, watching the room", VISITOR, "cat", 1000, 750),
  photo("gallery-286.webp", "A black cat with green eyes sitting on a tiled floor", VISITOR, "cat", 750, 1000),
  photo("gallery-016.webp", "Two cats napping on the levels of a green cat tree", VISITOR, "cat", 750, 1000),
  photo("gallery-262.webp", "Dozens of cats seen from above, tangled together on the floor", VISITOR, "sanctuary", 1000, 1000),
  photo("gallery-152.webp", "A ginger-and-white kitten stepping off a woven mat", VISITOR, "cat", 750, 1000),
  photo("gallery-266.webp", "A cat curled up asleep inside a wooden exercise wheel", VISITOR, "cat", 753, 1000),
  photo("gallery-128.webp", "A calico cat dozing on a cushion, another cat lying behind her", VISITOR, "cat", 1000, 1000),
  photo("gallery-477.webp", "Cats on a plaid bed beside woven cat pods and a play tunnel", VISITOR, "sanctuary", 750, 1000),
  photo("gallery-221.webp", "A white cat sitting on a wooden step under fairy lights", VISITOR, "cat", 750, 1000),
  photo("gallery-157.webp", "A ginger cat resting on a wooden floor with its eyes half closed", VISITOR, "cat", 1000, 1000),
  photo("gallery-528.webp", "A black cat perched inside a green cat tree by the window", VISITOR, "cat", 750, 1000),
  photo("gallery-323.webp", "A floor full of cats milling about the sanctuary hall", VISITOR, "sanctuary", 1000, 750),
  photo("gallery-213.webp", "A grey-and-white cat asleep on a scratching pad", VISITOR, "cat", 753, 1000),
  photo("gallery-539.webp", "A cat peeking out of a round hidey-hole in a cat tree", VISITOR, "cat", 750, 1000),
  photo("gallery-238.webp", "A white cat sprawled asleep in a sunny corner", VISITOR, "cat", 750, 1000),
  photo("gallery-456.webp", "Cats lounging on a window bench and a striped rug in the sanctuary", VISITOR, "sanctuary", 750, 1000),
  photo("gallery-217.webp", "A tabby cat sitting upright on a wooden floor, looking at the camera", VISITOR, "cat", 750, 1000),
  photo("gallery-159.webp", "A cream cat resting on a window ledge, nibbling at the mesh", VISITOR, "cat", 753, 1000),
  photo("gallery-253.webp", "A grey tabby cat stretched out on a mint-green wall perch", VISITOR, "cat", 753, 1000),
  photo("gallery-374.webp", "A pile of cats curled up together on a patterned mat", VISITOR, "sanctuary", 562, 1000),
  photo("gallery-133.webp", "A black cat sitting among food bowls, glancing over its shoulder", VISITOR, "cat", 753, 1000),
  photo("gallery-250.webp", "A white cat with a tabby cap reaching down from a cushion", VISITOR, "cat", 750, 1000),
  photo("gallery-270.webp", "Two pale cats asleep on a padded bench", VISITOR, "cat", 562, 1000),
  photo("gallery-536.webp", "Cats napping on round woven poufs on the sanctuary floor", VISITOR, "sanctuary", 1000, 750),
  photo("gallery-338.webp", "A tortoiseshell cat walking across the sanctuary floor", VISITOR, "cat", 750, 1000),
  photo("gallery-465.webp", "A white cat with a black tail strolling down the hall", VISITOR, "cat", 750, 1000),
  photo("gallery-561.webp", "Cats waiting around their bowls at feeding time", VISITOR, "sanctuary", 750, 1000),
];

export const CAFE_PHOTOS: BiralBariPhoto[] = [
  photo("cafe-01.webp", "Inside Robbie Bobbie Cat Café: the coffee counter under warm pendant lights", CAFE, "cafe", 3024, 4032),
  photo("cafe-04.webp", "A cappuccino with a cat's face drawn in the latte art", "Dr. Farid Hossain Chowdhury", "cafe", 3072, 4096),
  photo("cafe-02.webp", "Plated desserts on a café table, with a flower wall behind", CAFE, "cafe", 3024, 4032),
  photo("cafe-06.webp", "Café seating beside a wall of pastel flowers", "rayhanul amin Nafis", "cafe", 3024, 4032),
  photo("cafe-05.webp", "A cat-shaped mirror and cat paintings on the café's brick wall", "rayhanul amin Nafis", "cafe", 3024, 4032),
  photo("cafe-08.webp", "The Biral Bari building in Bashundhara, grey brick under a red-edged roof", "Saibur Rahman Jim", "building", 824, 821),
];
