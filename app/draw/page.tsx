import type { Metadata } from 'next';
import TarotDraw from '@/components/TarotDraw';
import '../report/song-report.css';
import './divination.css';
import './tarot.css';
import './dream.css';
import './print.css';
import './cyber.css';
import './night-tarot.css';
export const metadata:Metadata={title:'塔罗手记 · 选阵与解牌',robots:{index:false,follow:false}};
export default function Page(){return <TarotDraw/>;}
