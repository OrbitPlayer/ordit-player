import type { FullscreenProvider, PiPProvider } from '../types';

export function createDefaultFullscreenProvider(): FullscreenProvider {
  return {
    request(target: Element) {
      const anyEl = target as any;
      if (target.requestFullscreen) return target.requestFullscreen();
      if (anyEl.webkitRequestFullscreen) return anyEl.webkitRequestFullscreen();
    },
    exit() {
      const anyDoc = document as any;
      if (document.exitFullscreen) return document.exitFullscreen();
      if (anyDoc.webkitExitFullscreen) return anyDoc.webkitExitFullscreen();
    },
    isFullscreen(target?: Element) {
      const anyDoc = document as any;
      const el = document.fullscreenElement || anyDoc.webkitFullscreenElement;
      return target ? el === target : !!el;
    }
  };
}

export function createDefaultPiPProvider(): PiPProvider {
  return {
    async request(video: HTMLVideoElement) {
      const anyVideo = video as any;
      if (document.pictureInPictureEnabled && (video as any).requestPictureInPicture) {
        await (video as any).requestPictureInPicture();
        return;
      }
      if (anyVideo.webkitSetPresentationMode) {
        anyVideo.webkitSetPresentationMode('picture-in-picture');
        return;
      }
      throw new Error('PiP not supported');
    },
    async exit(video: HTMLVideoElement) {
      const anyDoc = document as any;
      const anyVideo = video as any;
      if (document.pictureInPictureElement && (anyDoc.exitPictureInPicture)) {
        await anyDoc.exitPictureInPicture();
        return;
      }
      if (anyVideo.webkitSetPresentationMode) {
        anyVideo.webkitSetPresentationMode('inline');
      }
    },
    isPiP(video: HTMLVideoElement) {
      const anyDoc = document as any;
      const anyVideo = video as any;
      if ('pictureInPictureElement' in document) {
        return (document as any).pictureInPictureElement === video;
      }
      if (anyVideo.webkitPresentationMode) {
        return anyVideo.webkitPresentationMode === 'picture-in-picture';
      }
      return false;
    }
  };
}

