// 고른 스타일로 오늘의 낮과 밤 그림을 그린다
import { type Background, backgroundOn } from './background.ts';
import { type Config, checkName } from './config.ts';
import { breedName, flockOf } from './flock.ts';
import type { Sheep } from './sheep.ts';
import * as classic from './styles/classic/render.ts';
import { loadAssets as loadClassic } from './styles/classic/assets.ts';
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
  const assets = loadFelt(dir);
  const picture = (night: boolean) =>
    felt.render({ ...look, breed, background, common: felt.commonOn(today), night }, assets);
  return { day: picture(false), night: picture(true), note: `Style: felt. ${breedName(breed)}, background: ${background}.` };
}
