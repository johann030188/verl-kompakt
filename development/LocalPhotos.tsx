import {useState} from 'react';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import './local-photos.css';

const BASE=import.meta.env.BASE_URL;
const photos=[
 {id:'verler-see',title:'Verler See',alt:'Der Verler See im Morgengrauen mit Nebel über dem Wasser',author:'Walcoford',license:'4.0',file:'Verler_See_Morgen1.jpg',width:960,height:640,position:'50% 50%',guide:'https://www.verl.de/freizeit-kultur/verl-entdecken/rad-und-wandertouren.html'},
 {id:'oelbach-holter-wald',title:'Holter Wald am Ölbach',alt:'Holzsteg über den Ölbach im Holter Wald',author:'C-we',license:'4.0',file:'Verl-Holzsteg-Ölbach-Holter-Wald-2026-09-09.jpg',width:800,height:600,position:'50% 52%',guide:'https://www.schlossholtestukenbrock.de/rathaus-stadt/stadtportrait/naturraum-senne/sennebaeche-quellen-und-baeche-in-shs'},
 {id:'st-anna-verl',title:'St. Anna im Verler Stadtkern',alt:'Außenaufnahme des Turms der St.-Anna-Kirche in Verl',author:'C-we',license:'3.0',file:'Verl_-_St._Anna_Kirche_-_Blick_auf_den_Turm.jpg',width:690,height:920,position:'50% 32%',guide:'https://www.verl.de/freizeit-kultur/verl-entdecken/historischer-stadtrundgang.html'}
];
type Photo=typeof photos[number];

function LocalPhoto({photo,children}: {photo:Photo,children?:React.ReactNode}){
 const [failed,setFailed]=useState(false);
 const source='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.file);
 return <figure className="verl-photo">
  {!failed&&<img src={BASE+'bilder/'+photo.id+'.webp'} width={photo.width} height={photo.height} alt={photo.alt} style={{objectPosition:photo.position}} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>}
  <figcaption className="verl-photo-caption">
   <strong>{photo.title}</strong>
   <small className="verl-photo-credit"><a href={source} target="_blank" rel="noreferrer" data-no-translate>{photo.author} / Wikimedia Commons</a><span aria-hidden="true"> · </span><a href={'https://creativecommons.org/licenses/by-sa/'+photo.license+'/'} target="_blank" rel="noreferrer" data-no-translate>CC BY-SA {photo.license}</a><span aria-hidden="true"> · </span><span>Größe und Bildausschnitt angepasst</span></small>
   {children}
  </figcaption>
 </figure>;
}

export function LocalPhotoTeaser({onOpen}:{onOpen:()=>void}){
 return <section className="verl-photo-section verl-photo-teaser" aria-labelledby="verl-photo-teaser-heading">
  <h2 id="verl-photo-teaser-heading">Ein Blick auf Verl</h2>
  <LocalPhoto photo={photos[0]}><button className="text-button" onClick={onOpen}>Weitere Fotos und Ausflugsziele <ArrowRight size={16}/></button></LocalPhoto>
 </section>;
}

export function LocalPhotoGallery(){
 return <section className="verl-photo-section" aria-labelledby="verl-photo-gallery-heading">
  <h3 id="verl-photo-gallery-heading">Verl in Bildern</h3>
  <div className="verl-photo-grid">{photos.map(photo=><LocalPhoto key={photo.id} photo={photo}>
   <a className="local-inline-link" href={photo.guide} target="_blank" rel="noreferrer">Infos zum Ort <ArrowUpRight size={16}/></a>
  </LocalPhoto>)}</div>
 </section>;
}
