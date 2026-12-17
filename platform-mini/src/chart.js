import {privatePage} from './privacy';
import {birthInfo,natal,calendar,recommend,today,shiftDay,firstDay,lastDay} from '../../shared/core';
import {PROVINCES} from '../../lib/ziwei/cities';
const defaults=()=>({mode:'notice',expanded:false,profile:null,guide:null,partial:'',day:calendar(today()),first:firstDay,last:lastDay,date:'1994-05-12',time:'08:00',unknown:false,gender:0,province:0,city:0,cities:['请选择'],palaces:[],palace:null,summary:'',sample:false,error:''});
privatePage({
  data:{...defaults(),lastDate:new Date(Date.now()+8*3600000).toISOString().slice(0,10),genders:['女','男'],provinces:['不校正地点',...PROVINCES.map(p=>p.name)]},
  onLoad(q){this.setData({daily:q?.view==='daily'});},
  personal(){this.setData({mode:'form'});},
  example(){this.renderChart(birthInfo({year:1994,month:5,day:12,clockHour:8,clockMinute:0},'female'),true);},
  clear(){this.setData(defaults());},
  onHide(){this.clear();},
  edit(){this.setData({mode:'form',palaces:[],palace:null,summary:'',profile:null,guide:null,partial:''});},
  today(){this.show(today());},
  choose(e){this.show(e.detail.value);},
  move(e){this.show(shiftDay(this.data.day.date,Number(e.currentTarget.dataset.step)));},
  show(date){
    if(date<firstDay||date>lastDay)return;
    const profile=this.data.profile;
    this.setData({day:calendar(date),guide:profile?recommend(profile,date):null});
  },
  change(e){
    const field=e.currentTarget.dataset.field,value=e.detail.value;
    if(field==='province'){
      const province=Number(value), entry=PROVINCES[province-1];
      this.setData({province,city:0,cities:entry?entry.cities.map(s=>s.name):['请选择']});
    } else if(['date','time','unknown','gender','city'].includes(field)){
      this.setData({[field]:field==='gender'||field==='city'?Number(value):value});
    }
  },
  calculate(){
    const d=this.data, [year,month,day]=d.date.split('-').map(Number), [clockHour,clockMinute]=d.time.split(':').map(Number);
    const raw={year,month,day,clockHour,clockMinute};
    const longitude=d.province?PROVINCES[d.province-1].cities[d.city].longitude:undefined;
    try { this.renderChart(birthInfo(raw,d.gender?'male':'female',longitude,d.unknown),false); }
    catch { this.setData({error:'请核对出生日期和时间。'}); }
  },
  renderChart(birth,sample){
    const {chart,profile,partial}=natal(birth);
    const palaces=chart.palaces.map(p=>({name:p.name,branch:'子丑寅卯辰巳午未申酉戌亥'[p.branch],
      stars:p.stars.map(s=>s.name+(s.brightnessRaw||'')+(s.siHua?'化'+s.siHua:'')).join(' · ')}));
    const guide=profile?recommend(profile,this.data.day.date):null;
    this.setData({mode:'chart',sample,profile,guide,partial:partial?.join(' · ')||'',palaces,
      palace:palaces.find(p=>p.name==='命宫'),summary:chart.wuxingJuName,error:''});
  },
  explain(){this.setData({expanded:!this.data.expanded});},
  switchView(){this.setData({daily:!this.data.daily});},
  inspect(e){this.setData({palace:this.data.palaces[Number(e.currentTarget.dataset.i)]});}
});
