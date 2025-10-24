import { PlayerInstance } from '@orbit-player/core';

const stage = document.getElementById('stage')!;
const player = new PlayerInstance(stage, { muted: true, preload: 'metadata' });
player.setSource('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4');
player.load();

document.getElementById('play')!.addEventListener('click', () => player.play());
document.getElementById('pause')!.addEventListener('click', () => player.pause());

