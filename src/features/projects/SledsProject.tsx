import {ExpressiveText} from '../../components/ExpressiveText';
import {useEffect,useRef,useState} from 'preact/hooks';
import {ChapterNavigation} from '../../components/ChapterNavigation';
import {SledsWordmark} from '../../components/SledsWordmark';
import {sleds,sledsReleases,sledsAlbumCredits} from '../../content/the-sleds';
import {useAudio} from '../audio/AudioProvider';
import {useRoute} from '../../app/router';
import {projects} from '../../content/projects';
import {ProjectRoles} from '../../components/ProjectRoles';
import signatureBrush from '../../content/signature-brush.json';

const faceCirclePath='M 593.5 105.1 C 617.9 117.9 638 142.2 649.7 169.8 C 658.1 191 655 215.4 646.5 240.8 C 639.1 267.3 621 287.5 597.7 301.2 C 576.5 314 551.1 320.3 526.7 314.6 C 499.1 310.8 477.9 297.9 454.6 281.1 C 433.4 263.9 419.6 242.9 417.5 219.6 C 414.3 196.3 420.7 170.9 431.3 148.6 C 443 125.3 462 107.3 483.2 96.7 C 502.3 87.1 522.5 85 541.5 88.2 C 549 89.2 555.3 91.4 561.7 94.5';
const faceCircleSegments=[
 [[593.5,105.1],[617.9,117.9],[638,142.2],[649.7,169.8]],
 [[649.7,169.8],[658.1,191],[655,215.4],[646.5,240.8]],
 [[646.5,240.8],[639.1,267.3],[621,287.5],[597.7,301.2]],
 [[597.7,301.2],[576.5,314],[551.1,320.3],[526.7,314.6]],
 [[526.7,314.6],[499.1,310.8],[477.9,297.9],[454.6,281.1]],
 [[454.6,281.1],[433.4,263.9],[419.6,242.9],[417.5,219.6]],
 [[417.5,219.6],[414.3,196.3],[420.7,170.9],[431.3,148.6]],
 [[431.3,148.6],[443,125.3],[462,107.3],[483.2,96.7]],
 [[483.2,96.7],[502.3,87.1],[522.5,85],[541.5,88.2]],
 [[541.5,88.2],[549,89.2],[555.3,91.4],[561.7,94.5]],
] as const;
function pointOnCubic(p:typeof faceCircleSegments[number],t:number){const u=1-t;return [u*u*u*p[0][0]+3*u*u*t*p[1][0]+3*u*t*t*p[2][0]+t*t*t*p[3][0],u*u*u*p[0][1]+3*u*u*t*p[1][1]+3*u*t*t*p[2][1]+t*t*t*p[3][1]] as const;}
function makeFaceCircleBrushStamps(){
 return faceCircleSegments.flatMap(segment=>{
  const lengthSamples=Array.from({length:65},(_,step)=>pointOnCubic(segment,step/64));
  const lengths=[0];
  lengthSamples.slice(1).forEach((point,index)=>lengths.push(lengths[index]+Math.hypot(point[0]-lengthSamples[index][0],point[1]-lengthSamples[index][1])));
  const length=lengths[lengths.length-1];
  // The home signature uses dense canvas stamps; keep the circle's stamp spacing
  // below one source pixel so the narrow side of the same nib cannot scallop.
  const count=Math.ceil(length/.65);
  return Array.from({length:count},(_,step)=>{
   const target=length*step/count;
   let upper=1;while(upper<lengths.length-1&&lengths[upper]<target)upper++;
   const lower=upper-1,span=lengths[upper]-lengths[lower],fraction=span?(target-lengths[lower])/span:0;
   return [lengthSamples[lower][0]+(lengthSamples[upper][0]-lengthSamples[lower][0])*fraction,lengthSamples[lower][1]+(lengthSamples[upper][1]-lengthSamples[lower][1])*fraction] as const;
  });
 });
}
const faceCircleBrushStamps=makeFaceCircleBrushStamps();
const sledsChapterLabels=['Music Videos','Records & Artwork','Listen'] as const;
const sledsChapterTargets=['sleds-videos','sleds-music','sleds-streaming'] as const;
export function SledsProject(){
 const audio=useAudio(),route=useRoute();
 const section=route.kind==='project'?route.section:undefined;
 const main=useRef<HTMLElement>(null);
 const [activeChapter,setActiveChapter]=useState(()=>section==='music-videos'?0:section==='music'?1:0);
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const heroFrame=useRef<HTMLElement>(null),heroPhoto=useRef<HTMLImageElement>(null);
 const [heroPhotoReady,setHeroPhotoReady]=useState(false),[heroViewBox,setHeroViewBox]=useState('0 0 1600 1157');
 useEffect(()=>{
  const frame=heroFrame.current,image=heroPhoto.current;
  if(!frame||!image)return;
  const parsePosition=(value:string,fallback:number)=>value.endsWith('%')?parseFloat(value)/100:value==='center'?.5:value==='right'||value==='bottom'?1:value==='left'||value==='top'?0:fallback;
  const update=()=>{
   const {width,height}=frame.getBoundingClientRect();if(!width||!height)return;
   const scale=Math.max(width/1600,height/1157),visibleWidth=width/scale,visibleHeight=height/scale;
   const position=getComputedStyle(image).objectPosition.split(/\s+/),x=parsePosition(position[0]||'50%',.5),y=parsePosition(position[1]||'50%',.5);
   const viewBox=[(1600-visibleWidth)*x,(1157-visibleHeight)*y,visibleWidth,visibleHeight].map(value=>Number(value.toFixed(2))).join(' ');
   setHeroViewBox(current=>current===viewBox?current:viewBox);
  };
  update();const observer=new ResizeObserver(update);observer.observe(frame);window.addEventListener('resize',update,{passive:true});
  return()=>{observer.disconnect();window.removeEventListener('resize',update);};
 },[]);
 useEffect(()=>{const image=heroPhoto.current;if(image?.complete&&image.naturalWidth)setHeroPhotoReady(true);},[]);
 useEffect(()=>{const query=matchMedia('(prefers-reduced-motion: reduce)'),update=()=>setReduced(query.matches);query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
 useEffect(()=>{
  const id=section==='music-videos'?'sleds-videos':section==='music'?'sleds-music':null;
  setActiveChapter(section==='music-videos'?0:section==='music'?1:0);
  if(!id)return;
  document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  document.getElementById(`${id}-title`)?.focus({preventScroll:true});
 },[section]);
 useEffect(()=>{
  const page=main.current,viewport=page?.parentElement;
  if(!page||!viewport)return;
  const panels=sledsChapterTargets.map(id=>document.getElementById(id)).filter((item):item is HTMLElement=>!!item);
  let frame=0;
  const update=()=>{
   const landmark=viewport.getBoundingClientRect().top+viewport.clientHeight/2;
   const active=panels.findIndex(panel=>{const box=panel.getBoundingClientRect();return box.top<=landmark&&box.bottom>landmark;});
   if(active>=0)setActiveChapter(active);
  };
  const onScroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
  update();viewport.addEventListener('scroll',onScroll,{passive:true});
  return()=>{cancelAnimationFrame(frame);viewport.removeEventListener('scroll',onScroll);};
 },[]);
 const jumpToChapter=(index:number)=>{
  const target=document.getElementById(sledsChapterTargets[index]);
  if(!target)return;
  setActiveChapter(index);
  target.scrollIntoView({behavior:reduced?'instant':'smooth'});
 };
 const [media,setMedia]=useState<string|null>(null);
 const start=(id:string)=>{audio.pause();setMedia(id);};
 // Starting the persistent soundtrack closes the page player, so the two
 // sources never compete. Only one external embed is mounted at a time.
 useEffect(()=>{if(audio.playing)setMedia(null);},[audio.playing]);
 return <main ref={main} id="main" class="sleds-page project-scroll-page">
  <section class="project-snap-panel sleds-overview"><figure class="sleds-band sleds-hero" ref={heroFrame}><img ref={heroPhoto} onLoad={()=>setHeroPhotoReady(true)} src={sleds.photo} srcSet={`${sleds.photoSmall} 960w, ${sleds.photo} 1600w`} sizes="100vw" width="1600" height="1157" alt={sleds.photoAlt}/><svg class={`sleds-face-annotation${heroPhotoReady?' is-ready':''}`} viewBox={heroViewBox} preserveAspectRatio="none" aria-hidden="true"><mask id="sleds-face-brush-mask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1157"><path class="sleds-face-reveal" pathLength="1" d={faceCirclePath}/></mask><g class="face-circle-brush" mask="url(#sleds-face-brush-mask)">{faceCircleBrushStamps.map(([x,y],index)=><ellipse key={index} cx={x} cy={y} rx={signatureBrush.major} ry={signatureBrush.minor} transform={`rotate(${signatureBrush.angle} ${x} ${y})`}/>)}</g></svg><div class="sleds-hero-roles"><ProjectRoles project={projects.find(item=>item.id==='the-sleds')!}/></div><figcaption class="sleds-hero-copy"><div class="sleds-hero-heading"><span class="eyebrow"><ExpressiveText text="Original Rock 'n' Roll Band"/></span><h1 class="sleds-project-wordmark"><span class="sr-only">The Sleds</span><SledsWordmark/></h1></div><div class="sleds-hero-caption"><div class="sleds-caption-index"><div class="sleds-caption-index-row"><ChapterNavigation labels={sledsChapterLabels} active={activeChapter} reduced={reduced} ariaLabel="The Sleds chapters" onSelect={jumpToChapter}/><a class="sleds-more-link" href={sleds.linktree} target="_blank" rel="noreferrer">More from The Sleds ↗</a></div></div><div class="sleds-caption-details"><span><strong>{sleds.caption}</strong> <span class="sleds-at-sign">@</span> <strong>{sleds.venue}</strong>{'  •  '}{sleds.location}{'  •  '}<span class="sleds-date">{sleds.date}</span></span><span><strong class="sleds-left-label">Left to right:</strong>{'   '}{sleds.members.map((member,index)=><>{index>0&&'  •  '}{member==='Jared Conroy'?<em>{member}</em>:member}</>)}</span></div></div></figcaption></figure></section>
  <section class="project-snap-panel sleds-videos" id="sleds-videos" aria-labelledby="sleds-videos-title"><div class="sleds-section-heading"><h2 id="sleds-videos-title" tabIndex={-1}>Music Videos</h2><span class="eyebrow">Sound, meet picture.</span></div>
   <div class="sleds-video-grid">{sleds.videos.map((video,index)=><article key={video.id}><div class="sleds-video-frame">{media===video.id?<iframe title={`${video.title} — The Sleds official music video`} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:<button class="sleds-video-poster" onClick={()=>start(video.id)} aria-label={`Watch ${video.title}`}><img src={video.thumbnail} alt="" loading="lazy" width="1280" height="720"/><span class="sleds-video-watch"><span class="sleds-video-play-icon" aria-hidden="true">▶</span>Watch video</span></button>}</div><div class="sleds-video-caption"><div><span class="eyebrow">0{index+1} / Music video</span><h3><ExpressiveText text={video.title}/></h3></div><div class="sleds-video-actions">{media===video.id&&<button onClick={()=>setMedia(null)}>Close video</button>}<a href={video.url} target="_blank" rel="noreferrer">YouTube ↗</a></div></div><p class="sleds-video-description">{video.description}</p></article>)}</div>
  </section>
  <section id="sleds-music" class="project-snap-panel sleds-releases" aria-labelledby="sleds-music-title"><div class="sleds-section-heading"><h2 id="sleds-music-title" tabIndex={-1}><ExpressiveText text="Records & Artwork"/></h2><span class="eyebrow">Music, image, and the work between.</span></div>
   <div class="sleds-release-grid">{sledsReleases.map(release=><article class={release.title==='Dirty Hearts & Restless Minds'?'sleds-dirty-hearts-release':undefined} key={release.image}><img src={release.src} alt={release.year} loading="lazy" width="1000" height="1000"/><span class="eyebrow">{release.year}</span><h3><ExpressiveText text={release.title}/></h3><p>{release.credit}</p>{release.track&&<button class="sleds-track-play" onClick={()=>{setMedia(null);audio.playTrack(release.track!);}}>Play {release.title} ↗</button>}</article>)}</div>
   <details class="sleds-album-credits"><summary><ExpressiveText text="Debut album  •  full songwriting & production credits"/></summary><img src={sledsAlbumCredits} alt="2021" loading="lazy" width="1000" height="1000"/></details>
  </section>
  <section id="sleds-streaming" class="project-snap-panel sleds-music" aria-labelledby="sleds-streaming-title"><div><span class="eyebrow">The soundtrack</span><h2 id="sleds-streaming-title" tabIndex={-1}>Give Us A Listen.</h2><p>The Sleds’ releases, straight from Spotify.</p><a href={sleds.spotify} target="_blank" rel="noreferrer">Open Spotify ↗</a></div><div class="sleds-spotify">{media==='spotify'?<><iframe title="The Sleds on Spotify" src={sleds.spotifyEmbed} width="100%" height="352" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/><button class="sleds-close-player" onClick={()=>setMedia(null)}>Close Spotify player</button></>:<button class="sleds-listen" onClick={()=>start('spotify')}><span class="eyebrow">The Sleds / Spotify</span><strong>Find your next<br/>favorite song.</strong><span>Listen to The Sleds <span aria-hidden="true">↗</span></span></button>}</div></section>
 </main>;
}
