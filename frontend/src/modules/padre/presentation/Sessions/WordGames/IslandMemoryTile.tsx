import { Star } from 'lucide-react';
import { words, type WordId } from './wordContent';
import './island-memory-tile.css';
type Props={id:WordId;visible:boolean;matched?:boolean;disabled?:boolean;label:string;onClick:()=>void;showName?:boolean};
export function IslandMemoryTile({id,visible,matched=false,disabled=false,label,onClick,showName=false}:Props){return <button type="button" className={`island-memory-tile${visible?' is-visible':''}${matched?' is-matched':''}`} aria-label={label} aria-pressed={visible} disabled={disabled} onClick={onClick}><span className="island-memory-tile-inner"><span className="island-memory-tile-back" aria-hidden="true"/><span className="island-memory-tile-front"><img src={words[id].image} alt=""/>{showName&&<span className="island-memory-tile-name">{words[id].name}</span>}{matched&&<Star className="island-memory-tile-star" fill="currentColor" aria-hidden="true"/>}</span></span></button>}
