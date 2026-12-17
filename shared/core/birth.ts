import { calculateTrueSolarTime, resolveZiweiDayOffset, shiftGregorianDate, isValidGregorianDate } from '../../lib/ziwei/true-solar-time';
import type { BirthInfo } from '../../lib/ziwei/types';
type Raw = NonNullable<BirthInfo['origInput']>;
export function birthInfo(raw:Raw, gender:BirthInfo['gender'], longitude?:number, unknown=false):BirthInfo {
  const {year,month,day,clockHour,clockMinute}=raw;
  if(!isValidGregorianDate(year,month,day)||year<1900||year>2099||
     !['male','female'].includes(gender)|| (longitude!==undefined&&(!Number.isFinite(longitude)||Math.abs(longitude)>180)))
    throw Error('请核对公历生日、性别和地点。');
  if(unknown) return {year,month,day,hour:0,timeUnknown:true,gender};
  if(!Number.isInteger(clockHour)||clockHour<0||clockHour>23||!Number.isInteger(clockMinute)||clockMinute<0||clockMinute>59)
    throw Error('请填写准确的出生时分。');
  const solar=calculateTrueSolarTime({...raw,longitude});
  return {...shiftGregorianDate(raw,resolveZiweiDayOffset(solar)),hour:solar.branch,gender,longitude,origInput:raw};
}

