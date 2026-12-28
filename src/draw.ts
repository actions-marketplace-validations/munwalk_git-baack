// 고른 스타일로 오늘의 양과 잔디밭을 낮과 밤으로 그린다
import { type Background, backgroundOn } from './background.ts';
import { type Config, checkName } from './config.ts';
import { breedName, flockOf } from './flock.ts';
import { loadAssets as loadGrass } from './grass/assets.ts';
import * as grass from './grass/render.ts';
import type { ContributionDay, Sheep } from './sheep.ts';
import * as classic from './styles/classic/render.ts';
import { loadAssets as loadClassic } from './styles/classic/assets.ts';
import * as pixel from './styles/pixel/render.ts';
import { loadAssets as loadPixel } from './styles/pixel/assets.ts';
import * as felt from './styles/felt/render.ts';
import { loadAssets as loadFelt } from './styles/felt/assets.ts';

export interface Drawing {
  day: string;
  night: string;
  /** 실행 화면에 남길 말 */
  note: string;
}

type Wanted = Pick<Config, 'style' | 'background' | 'username' | 'name' | 'color'>;

export function draw(config: Wanted, { state, clothes, rainbow, met }: Sheep, today: string, dir: string): Drawing {
  const look = { state, clothes, color: rainbow ? 'rainbow' : config.color } as const;

  if (config.style === 'classic') {
    const assets = loadClassic(dir);
    checkName(config.name, assets.font);
    const picture = (night: boolean) => classic.render({ ...look, name: config.name, night }, assets);
    const ignored = config.background ? ' The classic style has only one background, so "background" was ignored.' : '';
    return { day: picture(false), night: picture(true), note: `Style: classic.${ignored}` };
  }

  const breed = flockOf(config.username, today.slice(0, 4), met).at(-1)!;
  const wanted = config.background ?? 'random';
  const background: Background = wanted === 'random' ? backgroundOn(config.username, today) : wanted;
  const scene = { ...look, breed, background };
  let picture: (night: boolean) => string;
  if (config.style === 'pixel') {
    const assets = loadPixel(dir);
    picture = (night) => pixel.render({ ...scene, night }, assets);
  } else {
    const assets = loadFelt(dir);
    picture = (night) => felt.render({ ...scene, common: felt.commonOn(today), night }, assets);
  }
  return { day: picture(false), night: picture(true), note: `Style: ${config.style}. ${breedName(breed)}, background: ${background}.` };
}

/** 잔디밭. 양은 언제나 도트이고, 목장의 양과 같은 양이 같은 순서로 나온다 */
export function drawGrass(
  config: Pick<Config, 'username' | 'color'>,
  { state, rainbow, met }: Sheep,
  days: ContributionDay[],
  today: string,
  dir: string,
): Drawing {
  const flock = flockOf(config.username, today.slice(0, 4), met);
  const scene = { days, today, flock, state, color: rainbow ? 'rainbow' : config.color } as const;
  const assets = loadGrass(dir);
  return {
    day: grass.render({ ...scene, night: false }, assets),
    night: grass.render({ ...scene, night: true }, assets),
    note: `Grass: ${flock.map(breedName).join(', ')}.`,
  };
}
