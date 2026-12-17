import {privatePage,safeShare,shareResult,setShareVisibility} from './privacy';
import {spreads, readTable, parseTable, tableCode, shuffledDeck} from '../../shared/core/tarot';
import {spiritScenarios, scoreSpiritScenarios} from '../../lib/divination/spirit-scenarios';
import {spiritCards, spiritDimensionCopy} from '../../lib/divination/spirit-copy';
import {traits, playBand} from '../../lib/divination/mini-ipip';
import {matchSpirit} from '../../lib/divination/spirit-match';
import {cyberPrompts} from '../../lib/divination/cyber-prompts';
import {minorArcana} from '../../lib/divination/minor-arcana';

const art = index => './art/' + String(index).padStart(2,'0') + '.jpg';
const backs = [0,1,2,3,4,5,6];
privatePage({
  data: {mode:'entry', spreads:spreads.map(({name,intro})=>({name,intro})), spreadIndex:0, backs, picked:0, ticket:false},
  onLoad(query) {
    const table = parseTable(query && query.card);
    if (table) this.showTable(table);
  },
  onUnload() { clearTimeout(this.timer); },
  chooseSpread(e) { this.setData({spreadIndex:Number(e.currentTarget.dataset.i)}); },
  shuffle() {
    if(this.data.mode!=='entry') return;
    this.deck = shuffledDeck(n=>Math.floor(Math.random()*n));
    this.hand = [];
    this.setData({mode:'shuffle',picked:0,slot:spreads[this.data.spreadIndex].slots[0].name});
    this.timer = setTimeout(()=>this.setData({mode:'pick'}),720);
  },
  draw(e) {
    if(this.data.mode!=='pick') return;
    const i=Number(e.currentTarget.dataset.i);
    if(!backs.includes(i)) return;
    this.hand.push(this.deck.splice(i,1)[0]);
    const spread=spreads[this.data.spreadIndex];
    if(this.hand.length===spread.slots.length) this.showTable({spread:spread.id,cards:this.hand});
    else this.setData({picked:this.hand.length,slot:spread.slots[this.hand.length].name});
  },
  showTable(table) {
    const reading=readTable(table);
    this.table=table;
    const rows=reading.rows.map(row=>{
      const {index,reversed}=row;
      const task=index<22?cyberPrompts[index][reversed?'rev':'up']:null;
      const minor=minorArcana[index-22];
      return {...row,art:art(index),task:task?task.challenge:minor[reversed?'revAction':'upAction']};
    });
    this.setData({mode:'result',rows,row:rows[0],ticket:false,synthesis:reading.synthesis,spreadName:reading.spread.name});
    setShareVisibility(true);
  },
  selectRow(e) { this.setData({row:this.data.rows[Number(e.currentTarget.dataset.i)],ticket:false}); },
  toggleTicket() { this.setData({ticket:!this.data.ticket}); },
  restart() { clearTimeout(this.timer); this.table=null; this.hand=[]; this.answers=[]; this.setData({mode:'entry',ticket:false}); setShareVisibility(false); },
  startQuiz() { this.answers=[]; this.question(0); },
  question(i) { this.setData({mode:'quiz',question:spiritScenarios[i],questionIndex:i,previous:this.answers[i]||0}); },
  backQuestion() { if(this.data.questionIndex>0) this.question(this.data.questionIndex-1); },
  answer(e) {
    const i=this.data.questionIndex, value=Number(e.currentTarget.dataset.i)+1;
    if(this.data.mode!=='quiz'||!Number.isInteger(value)||value<1||value>5) return;
    this.answers[i]=value;
    if(i<spiritScenarios.length-1) return this.question(i+1);
    const scores=scoreSpiritScenarios(this.answers), index=matchSpirit(scores), spirit=spiritCards[index];
    this.setData({mode:'spirit',spiritName:spirit.name,spiritArt:art(index),tryIt:spirit.tryIt,
      dimensions:traits.map(key=>({label:spiritDimensionCopy[key].label,reading:spiritDimensionCopy[key][playBand(scores[key])].reading}))});
  },
  onShareAppMessage() {
    if(!this.table||this.data.mode!=='result') return safeShare();
    const card=this.data.rows[0];
    return shareResult(tableCode(this.table),this.data.spreadName+' · '+card.name+' '+card.position,'/tarot/art/'+card.art.split('/').pop());
  }
});
