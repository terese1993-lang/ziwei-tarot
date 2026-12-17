import { privatePage } from './privacy';
import { today,calendar } from '../../shared/core';
import entries from '../../shared/core/navigation.json';
privatePage({
  data:{entries},
  onShow(){
    const day=calendar(today());
    const [year,month,date]=day.date.split('-');
    this.setData({year,month:Number(month),date,day});
  }
});
