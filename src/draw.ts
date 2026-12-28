// 고른 스타일로 오늘의 양과 잔디밭을 낮과 밤으로 그린다
import { BACKGROUNDS, backgroundOn } from './background.ts';
import { type Config, checkName } from './config.ts';
import { type Breed, breedName, shownOn } from './flock.ts';
import { loadAssets as loadGrass } from './grass/assets.ts';
import * as grass from './grass/render.ts';
import { MEADOWS, meadowOn } from './meadow.ts';
import type { ContributionDay, Sheep } from './sheep.ts';
import * as classic from './styles/classic/render.ts';
import { loadAssets as loadClassic } from './styles/classic/assets.ts';
import * as pixel from './styles/pixel/render.ts';
import { loadAssets as loadPixel } from './styles/pixel/assets.ts';
import * as felt from './styles/felt/render.ts';
import { loadAssets as loadFelt } from './styles/felt/assets.ts';

export interface Pictures {
  day: string;
  night: string;
}

export interface Drawing extends Pictures {
  /** 실행 화면에 남길 말 */
  note: string;
}

type Wanted = Pick<Config, 'style' | 'background' | 'favorite' | 'username' | 'timezone' | 'name' | 'color'>;

function isOneOf<T extends string>(choices: readonly T[], value: string): value is T {
  return choices.some((choice) => choice === value);
}

/** flock은 만난 양을 만난 순서대로 */
export function draw(config: Wanted, { state, clothes, rainbow }: Sheep, flock: readonly Breed[], today: string, dir: string): Drawing {
  const look = { state, clothes, color: rainbow ? 'rainbow' : config.color } as const;

  if (config.style === 'classic') {
    const assets = loadClassic(dir);
    checkName(config.name, assets.font);
    const wanted = config.background ?? 'random';
    const usable = wanted === 'random' || wanted === 'season' || isOneOf(MEADOWS, wanted);
    const meadow = meadowOn(usable ? wanted : 'random', config.username, today, config.timezone);
    const picture = (night: boolean) => classic.render({ ...look, meadow, name: config.name, night }, assets);
    const notes = [`Style: classic. Background: ${meadow}.`];
    if (!usable) notes.push(`The background "${wanted}" is only for the pixel and felt styles, so a random one is here.`);
    if (config.favorite) notes.push('The classic style has only one kind of sheep, so "favorite" was ignored.');
    return { day: picture(false), night: picture(true), note: notes.join(' ') };
  }

  const { favorite } = config;
  const breed = shownOn(flock, favorite, config.username, today);
  const wanted = config.background ?? 'random';
  const usable = isOneOf(BACKGROUNDS, wanted);
  const background = usable ? wanted : backgroundOn(config.username, today);
  const scene = { ...look, breed, background };
  let picture: (night: boolean) => string;
  if (config.style === 'pixel') {
    const assets = loadPixel(dir);
    picture = (night) => pixel.render({ ...scene, night }, assets);
  } else {
    const assets = loadFelt(dir);
    picture = (night) => felt.render({ ...scene, common: felt.commonOn(today), night }, assets);
  }
  const waiting = favorite && favorite !== 'random' && breed !== favorite ? ` You have not met ${breedName(favorite)} yet, so the newest sheep is here.` : '';
  const other = usable || wanted === 'random' ? '' : ` The background "${wanted}" is only for the classic style, so a random one is here.`;
  return {
    day: picture(false),
    night: picture(true),
    note: `Style: ${config.style}. ${breedName(breed)}, background: ${background}.${waiting}${other}`,
  };
}

/** 잔디밭. 양은 언제나 도트이고, 목장의 양과 같은 양이 같은 순서로 나온다 */
export function drawGrass(
  config: Pick<Config, 'color'>,
  { state, rainbow }: Sheep,
  flock: readonly Breed[],
  days: ContributionDay[],
  today: string,
  since: string,
  dir: string,
): Pictures {
  const scene = { days, today, since, flock, state, color: rainbow ? 'rainbow' : config.color } as const;
  const assets = loadGrass(dir);
  return {
    day: grass.render({ ...scene, night: false }, assets),
    night: grass.render({ ...scene, night: true }, assets),
  };
}
