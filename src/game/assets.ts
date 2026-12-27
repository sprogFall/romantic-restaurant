import { ImageSourcePropType } from 'react-native';

export const ITEM_IMAGES: Record<string, ImageSourcePropType> = {
  coffee_1: require('../../assets/items/coffee_1.png'),
  coffee_2: require('../../assets/items/coffee_2.png'),
  coffee_3: require('../../assets/items/coffee_3.png'),
  coffee_4: require('../../assets/items/coffee_4.png'),
  coffee_5: require('../../assets/items/coffee_5.png'),
  coffee_6: require('../../assets/items/coffee_6.png'),
  coffee_7: require('../../assets/items/coffee_7.png'),
  coffee_8: require('../../assets/items/coffee_8.png'),

  bakery_1: require('../../assets/items/bakery_1.png'),
  bakery_2: require('../../assets/items/bakery_2.png'),
  bakery_3: require('../../assets/items/bakery_3.png'),
  bakery_4: require('../../assets/items/bakery_4.png'),
  bakery_5: require('../../assets/items/bakery_5.png'),
  bakery_6: require('../../assets/items/bakery_6.png'),
  bakery_7: require('../../assets/items/bakery_7.png'),
  bakery_8: require('../../assets/items/bakery_8.png'),

  beach_1: require('../../assets/items/beach_1.png'),
  beach_2: require('../../assets/items/beach_2.png'),
  beach_3: require('../../assets/items/beach_3.png'),
  beach_4: require('../../assets/items/beach_4.png'),
  beach_5: require('../../assets/items/beach_5.png'),
  beach_6: require('../../assets/items/beach_6.png'),

  shell_1: require('../../assets/items/shell_1.png'),
  shell_2: require('../../assets/items/shell_2.png'),
  shell_3: require('../../assets/items/shell_3.png'),
  shell_4: require('../../assets/items/shell_4.png'),
  shell_5: require('../../assets/items/shell_5.png'),

  coin_1: require('../../assets/items/coin_1.png'),
  coin_pile: require('../../assets/items/coin_pile.png'),
  gem_1: require('../../assets/items/gem_1.png'),
  gem_pile: require('../../assets/items/gem_pile.png'),

  gen_coffee: require('../../assets/items/gen_coffee.png'),
  gen_bakery: require('../../assets/items/gen_bakery.png'),
  gen_beach: require('../../assets/items/gen_beach.png'),

  seafood_1: require('../../assets/items/seafood_1.png'),
  seafood_2: require('../../assets/items/seafood_2.png'),
  seafood_3: require('../../assets/items/seafood_3.png'),
  seafood_4: require('../../assets/items/seafood_4.png'),
  seafood_5: require('../../assets/items/seafood_5.png'),
  gen_seafood: require('../../assets/items/gen_seafood.png'),

  pet_1: require('../../assets/items/pet_1.png'),
  pet_2: require('../../assets/items/pet_2.png'),
  pet_3: require('../../assets/items/pet_3.png'),
  pet_4: require('../../assets/items/pet_4.png'),
  pet_5: require('../../assets/items/pet_5.png'),
  gen_pet: require('../../assets/items/gen_pet.png'),
  gen_orange: require('../../assets/items/gen_orange.png'),
  gift_chest: require('../../assets/items/gift_chest.png'),
};

export const UI_IMAGES = {
  storage: require('../../assets/items/ui_storage.png') as ImageSourcePropType,
  renovate: require('../../assets/items/ui_renovate.png') as ImageSourcePropType,
  coin: require('../../assets/items/coin_1.png') as ImageSourcePropType,
  gem: require('../../assets/items/gem_1.png') as ImageSourcePropType,
};

export const CUSTOMER_IMAGES: Record<'leo' | 'maya' | 'nora' | 'claire', ImageSourcePropType> = {
  leo: require('../../assets/customers/leo.png'),
  maya: require('../../assets/customers/maya.png'),
  nora: require('../../assets/customers/nora.png'),
  claire: require('../../assets/customers/claire.png'),
};

export const SCENE_IMAGES = {
  backdrop: require('../../assets/scenes/board_backdrop.jpg') as ImageSourcePropType,
  cafeBefore: require('../../assets/scenes/cafe_before.jpg') as ImageSourcePropType,
  cafeAfter: require('../../assets/scenes/cafe_after.jpg') as ImageSourcePropType,
};

export const AUDIO_ASSETS = {
  pop: require('../../assets/audio/pop.wav'),
  merge: require('../../assets/audio/merge.wav'),
  coin: require('../../assets/audio/coin.wav'),
  order: require('../../assets/audio/order.wav'),
  renovate: require('../../assets/audio/renovate.wav'),
  error: require('../../assets/audio/error.wav'),
};
