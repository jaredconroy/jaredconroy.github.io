import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks';
import {lazy,Suspense} from 'preact/compat';
import {AudioProvider} from '../features/audio/AudioProvider';
import {Player} from '../components/Player';
import {Landing} from '../features/landing/Landing';
import {Overlay} from '../components/Overlay';
import {ProjectView,GameView,Missing} from '../features/projects/ProjectView';
import {parseRoute,useRoute} from './router';
import {MainNavigation} from '../components/MainNavigation';
import {baseTheme,projects} from '../content/projects';
import {AFROMAN_ORANGE,FOUL_BALLS_INK,FOUL_BALLS_PURPLE,GRAPHIC_DESIGN_TEAL,ILLUSTRATION_MAROON,SLEDS_BLUE} from '../content/palette';
import {usePageSurface} from './usePageSurface';
import {usePaintedColor} from './usePaintedColor';
import {TAB_STROKE_MS} from '../features/landing/timing';
const SignatureEditor=import.meta.env.DEV&&new URLSearchParams(location.search).get('signature-editor')==='1'?lazy(()=>import('../features/signature-editor/SignatureEditor')):null;
const projectHeaderPalettes:Record<string,{surface:string;ink:string;highlight:string}>={
 'foul-balls':{surface:FOUL_BALLS_INK,ink:'#ffffff',highlight:FOUL_BALLS_PURPLE},
 'the-sleds':{surface:'#19364d',ink:'#ffffff',highlight:SLEDS_BLUE},
 'design':{surface:'#173458',ink:'#ffffff',highlight:GRAPHIC_DESIGN_TEAL},
 'illustration':{surface:'#dcebf6',ink:'#173458',highlight:ILLUSTRATION_MAROON},
 'afroman':{surface:'#000000',ink:'#ffffff',highlight:AFROMAN_ORANGE},
};
function Shell(){
 const route=useRoute();
 const isOverlay=route.kind==='overlay';
 const visibleRoute=isOverlay?parseRoute(route.background):route;
 const [introDone,setIntroDone]=useState(false);
 const [landingTheme,setLandingTheme]=useState<string|null>(null);
 const [chapterSurface,setChapterSurface]=useState('#ffffff');
 const [projectNavigationTarget,setProjectNavigationTarget]=useState<HTMLDivElement|null>(null);
 const [signatureEditing,setSignatureEditing]=useState(false);
 const [returnHeaderPalette,setReturnHeaderPalette]=useState<{surface:string;ink:string;highlight:string}|null>(null);
 const [returnHeaderLeaving,setReturnHeaderLeaving]=useState(false);
 const [reduced,setReduced]=useState(matchMedia('(prefers-reduced-motion: reduce)').matches);
 const root=useRef<HTMLDivElement>(null),spot=useRef<HTMLDivElement>(null),headerElement=useRef<HTMLElement>(null),headerCollapse=useRef(0);
 useEffect(()=>{const mq=matchMedia('(prefers-reduced-motion: reduce)');const fn=()=>setReduced(mq.matches);mq.addEventListener('change',fn);return()=>mq.removeEventListener('change',fn);},[]);
 useEffect(()=>{const container=root.current;if(!container||reduced||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;let frame=0;const move=(e:PointerEvent)=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(spot.current)spot.current.style.transform=`translate3d(${e.clientX-125}px,${e.clientY-125}px,0)`;});};window.addEventListener('pointermove',move,{passive:true});return()=>{cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);};},[reduced]);
 const path=visibleRoute.kind;
 const viewKey=path+(visibleRoute.kind==='project'?visibleRoute.id:'');
 const smartHeader=path==='project'||path==='game';
 const previousHeaderPath=useRef(path);
 useLayoutEffect(()=>{
  const header=headerElement.current;
  if(header){
   if(previousHeaderPath.current==='home'&&(path==='project'||path==='game')&&!reduced)header.dataset.homeEntry='true';
   else delete header.dataset.homeEntry;
  }
  previousHeaderPath.current=path;
 },[viewKey,reduced]);
 useEffect(()=>{
  const header=headerElement.current;
  if(!header)return;
  headerCollapse.current=0;
  header.style.setProperty('--header-collapse','0px');
  if(!smartHeader)return;
  let previousY=window.scrollY;
  const onScroll=()=>{
   const y=window.scrollY,delta=y-previousY;
   previousY=y;
   const safeTop=root.current?parseFloat(getComputedStyle(root.current).paddingTop)||0:0;
   const maxCollapse=header.offsetHeight+safeTop;
   headerCollapse.current=y<=0?0:Math.max(0,Math.min(maxCollapse,headerCollapse.current+delta));
   header.style.setProperty('--header-collapse',`${headerCollapse.current}px`);
  };
  window.addEventListener('scroll',onScroll,{passive:true});
  return()=>window.removeEventListener('scroll',onScroll);
 },[smartHeader,viewKey]);
 const previousPath=useRef(viewKey);
 useLayoutEffect(()=>{
  // Project routes scroll inside .view-container, not the document. Reset both
  // containers before paint so a browser-restored document offset cannot show
  // the page a few pixels down and then jump back to its true top.
  if(isOverlay)return;
  window.scrollTo(0,0);
  const viewport=root.current?.querySelector<HTMLElement>('.view-container');
  // Project viewports have scroll-behavior:smooth for user navigation. A plain
  // scrollTop assignment follows that CSS and animates the reset, which looks
  // exactly like a late restoration jump on reload. Force this reset to be instant.
  if(viewport)viewport.scrollTo({top:0,left:0,behavior:'instant'});
 },[viewKey,isOverlay]);
 useEffect(()=>{if(viewKey!==previousPath.current&&!isOverlay){window.scrollTo(0,0);requestAnimationFrame(()=>{const main=document.getElementById('main');main?.setAttribute('tabindex','-1');main?.focus({preventScroll:true});});}previousPath.current=viewKey;},[viewKey,isOverlay]);
 useEffect(()=>{document.querySelector('main')?.setAttribute('tabindex','-1');document.title=route.kind==='overlay'?`${route.panel==='about'?'About':'Contact'} — Jared`:route.kind==='project'?`${projects.find(p=>p.id===route.id)?.title||'Project'} — Jared`:route.kind==='game'?'Play Afroman — Jared':'Jared — Multidisciplinary Creative';},[route]);
 const themeProject=visibleRoute.kind==='project'?projects.find(p=>p.id===visibleRoute.id):visibleRoute.kind==='game'?projects.find(p=>p.id==='afroman'):projects.find(p=>p.id===landingTheme);
 const lastProjectId=useRef<string|null>(null);
 if(visibleRoute.kind==='project')lastProjectId.current=visibleRoute.id;
 else if(visibleRoute.kind==='game')lastProjectId.current='afroman';
 const theme=themeProject?.theme||baseTheme;
 const headerPalette=themeProject?projectHeaderPalettes[themeProject.id]:undefined;
 const lastDedicatedPalette=useRef<{surface:string;ink:string;highlight:string}>({surface:'#173458',ink:'#ffffff',highlight:'#ffffff'});
 const wasDedicated=useRef(smartHeader);
 useEffect(()=>{
  if(smartHeader){
   if(headerPalette)lastDedicatedPalette.current=headerPalette;
   setReturnHeaderPalette(null);setReturnHeaderLeaving(false);
  }else if(path==='home'&&wasDedicated.current){
   setReturnHeaderPalette(lastDedicatedPalette.current);setReturnHeaderLeaving(false);
  }
  wasDedicated.current=smartHeader;
 },[smartHeader,path,headerPalette?.surface,headerPalette?.ink,headerPalette?.highlight]);
 const returnHeaderVisible=path==='home'&&(returnHeaderPalette!==null||wasDedicated.current);
 const activeHeaderPalette=returnHeaderVisible?(returnHeaderPalette||lastDedicatedPalette.current):headerPalette;
 const pageSurface=visibleRoute.kind==='project'&&visibleRoute.id==='design'?chapterSurface:(path==='home'||path==='overlay')&&landingTheme==='illustration'?'#ffffff':theme.background;
 const browserSurface=smartHeader||returnHeaderVisible?activeHeaderPalette?.surface||pageSurface:pageSurface;
 const headerVisible=smartHeader||returnHeaderVisible;
 const paintedHeaderVisible=useRef(headerVisible);
 const enteringHeader=headerVisible&&!paintedHeaderVisible.current;
 usePageSurface(pageSurface,reduced,visibleRoute.kind==='project'&&visibleRoute.id==='design'?500:600,headerVisible);
 usePaintedColor(root,'--painted-header-surface',activeHeaderPalette?.surface||theme.background,reduced||enteringHeader,300,color=>{if(headerVisible)document.documentElement.style.backgroundColor=color;});
 usePaintedColor(root,'--painted-player-surface',theme.playerBackground||theme.text,reduced,600);
 usePaintedColor(root,'--painted-play-button-surface',themeProject?.id==='the-sleds'?'#19364d':'#fffaf2',reduced,600);
 usePaintedColor(root,'--painted-nav-surface',headerVisible?(activeHeaderPalette?.highlight||theme.accent):theme.accent,reduced,400);
 useLayoutEffect(()=>{paintedHeaderVisible.current=headerVisible;},[headerVisible]);
 useLayoutEffect(()=>{
  // Safari/Chrome can show the document canvas and theme tint outside the app,
  // including the top safe area and overscroll. Keep those surfaces in theme.
  document.documentElement.style.setProperty('--browser-surface',browserSurface);
  document.documentElement.style.setProperty('--page-surface',pageSurface);
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content',browserSurface);
 },[browserSurface,pageSurface]);
 const pageIndex=visibleRoute.kind==='project'?projects.findIndex(p=>p.id===visibleRoute.id):visibleRoute.kind==='game'?projects.findIndex(p=>p.id==='afroman'):-1;
 const revealHeader=()=>{headerCollapse.current=0;headerElement.current?.style.setProperty('--header-collapse','0px');};
 return <div class={`app-shell ${path==='home'?'shell-home':''} ${smartHeader?'shell-project-route':''} ${path==='game'?'shell-game-route':''} ${returnHeaderVisible?'header-returning':''} ${returnHeaderLeaving?'header-returning-out':''} ${!introDone&&path==='home'?'intro-running':''}`} data-project-theme={themeProject?.id} ref={root} style={{'--illustration-maroon':ILLUSTRATION_MAROON,'--surface':theme.background,'--chapter-surface':chapterSurface,'--ink':theme.text,'--accent':theme.accent,'--accent-text':theme.accentText||theme.accent,'--player-surface':theme.playerBackground||theme.text,'--header-surface':activeHeaderPalette?.surface||theme.background,'--header-ink':activeHeaderPalette?.ink||theme.text,'--header-highlight':activeHeaderPalette?.highlight||theme.accent,'--tab-motion-duration':`${reduced?0:TAB_STROKE_MS}ms`}}>
 <div class="cursor-reveal" ref={spot} aria-hidden="true"/>
 <a class="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main')?.focus();}}>Skip to content</a>
 <header ref={headerElement} class={`header ${smartHeader?'project-route-header':''} ${returnHeaderVisible?'return-route-header':''} ${!introDone&&path==='home'?'intro-hidden':''}`} inert={!introDone&&path==='home'} onFocusCapture={revealHeader} onAnimationEnd={event=>{if(event.animationName==='header-band-down')delete headerElement.current?.dataset.homeEntry;if(event.animationName==='header-band-up'){setReturnHeaderPalette(null);setReturnHeaderLeaving(false);}}}>
  <div class="header-primary"><a class="wordmark" href="#/" aria-label="Jared Conroy home">jared conroy</a><MainNavigation active={route.kind==='overlay'?route.panel:'work'} activeProject={pageIndex>=0?pageIndex:undefined} reduced={reduced}/></div>
  <div class="featured-nav-slot" ref={setProjectNavigationTarget} hidden={path!=='home'}/>
 </header>
 {smartHeader&&<div class="header-spacer" aria-hidden="true"/>}
 <div class="view-container">
 <div hidden={path!=='home'}><Landing navigationTarget={projectNavigationTarget} visible={path==='home'} returnProjectId={path==='home'?lastProjectId.current:null} overlayOpen={isOverlay||signatureEditing} reduced={reduced} onIntroDone={()=>setIntroDone(true)} onThemeChange={setLandingTheme} onIndexAwakeChange={awake=>{if(awake&&returnHeaderVisible){if(reduced){setReturnHeaderPalette(null);setReturnHeaderLeaving(false);}else setReturnHeaderLeaving(true);}}}/></div>
 {path==='project'&&visibleRoute.kind==='project'&&<ProjectView id={visibleRoute.id} onSurfaceChange={setChapterSurface}/>}
 {path==='game'&&<GameView/>}
 {(path==='missing'||path==='overlay')&&<Missing/>}
 </div>
 <Player/>
 {SignatureEditor&&introDone&&path==='home'&&!isOverlay&&<Suspense fallback={null}><SignatureEditor onEditingChange={setSignatureEditing}/></Suspense>}
 {route.kind==='overlay'&&<Overlay key={route.panel} panel={route.panel}/>}
 </div>;
}
export function App(){return <AudioProvider><Shell/></AudioProvider>;}
