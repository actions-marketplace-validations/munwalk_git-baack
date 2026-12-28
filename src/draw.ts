// 고른 스타일로 오늘의 낮과 밤 그림을 그린다
import { type Background, backgroundOn } from './background.ts';
import { type Config, checkName } from './config.ts';
import { breedName, sheepOf } from './flock.ts';
import type { Sheep } from './sheep.ts';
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

export function draw(config: Wanted, { state, clothes, rainbow }: Sheep, today: string, dir: string): Drawing {
  const look = { state, clothes, color: rainbow ? 'rainbow' : config.color } as const;

  if (config.style === 'classic') {
    const assets = loadClassic(dir);
    checkName(config.name, assets.font);
    const picture = (night: boolean) => classic.render({ ...look, name: config.name, night }, assets);
    const ignored = config.background ? ' The classic style has only one background, so "background" was ignored.' : '';
    return { day: picture(false), night: picture(true), note: `Style: classic.${ignored}` };
  }

  const breed = sheepOf(config.username);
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
