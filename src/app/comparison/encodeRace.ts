import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, WebMOutputFormat, canEncodeVideo } from 'mediabunny';
import type { RaceFilm } from './racePresentation';
import type { SiteLanguage } from '../lib/siteLanguages';
import { raceCanvas, type RacePreview } from './raceCanvas';

const frameRate = 30;
const size = {width:1080,height:1920};
const candidates = [
  {codec:'avc',extension:'mp4'},
  {codec:'vp9',extension:'webm'},
  {codec:'vp8',extension:'webm'},
] as const;

export async function videoSettings() {
  for(const candidate of candidates){
    for(const dimensions of [size,{width:720,height:1280}]){
      if(await canEncodeVideo(candidate.codec,{...dimensions,frameRate}).catch(()=>false)){
        return {...candidate,...dimensions};
      }
    }
  }
  return null;
}

export type VideoSettings = NonNullable<Awaited<ReturnType<typeof videoSettings>>>;

export async function encodeRace({film,locale,settings,signal,notify,skin}: {
  skin?:RacePreview; film:RaceFilm; locale:SiteLanguage; settings:VideoSettings; signal:AbortSignal; notify:(percent:number)=>void;
}){
  const canvas=document.createElement('canvas');
  const {width,height,codec,extension}=settings;
  canvas.width=width;
  canvas.height=height;
  if (skin?.preview) throw Error('Preview cannot be exported');
  const draw=raceCanvas(canvas,film,locale,undefined,skin);
  const target=new BufferTarget();
  const format=extension==='mp4'?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat();
  const output=new Output({format,target});
  const quality=new Quality({bitrate:width===1080?5_000_000:3_000_000});
  const source=new CanvasSource(canvas,{codec,quality,keyFrameInterval:1});
  output.addVideoTrack(source,{frameRate});
  try{
    await Promise.all([document.fonts.ready,draw.ready]);
    signal.throwIfAborted();
    await output.start();
    const frames=Math.ceil(film.duration*frameRate);
    let percent=0;
    for(let i=0;i<frames;i++){
      signal.throwIfAborted();
      draw(i/frameRate);
      await source.add(i/frameRate,1/frameRate);
      const next=Math.floor((i+1)*99/frames);
      if(next!==percent){
        notify(next);
        percent=next;
      }
    }
    source.close();
    await output.finalize();
    signal.throwIfAborted();
    if(!target.buffer?.byteLength) throw Error('Empty video');
    return new Blob([target.buffer],{type:'video/'+extension});
  } finally {
    if(output.state==='started') await output.cancel();
    canvas.width=canvas.height=0;
  }
}
