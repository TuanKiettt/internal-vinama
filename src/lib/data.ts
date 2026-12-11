export type Gender = 'Nam' | 'Nữ';
export type Step = 'welcome' | 'gender' | 'region' | 'capture' | 'loading' | 'result';
export type RegionId = 'bac' | 'trung' | 'nam';
export interface Photo { original: Blob; cropped: Blob; }
export const regions = [
 { id:'bac',name:'Miền Bắc',title:'Nét duyên Kinh Bắc',detail:'Áo tứ thân · Quan họ · Làng Việt',crop:[152,87,359,448],size:[1083,576] },
 { id:'trung',name:'Miền Trung',title:'Dấu son cố đô',detail:'Nhật Bình · Cung đình · Xứ Huế',crop:[174,85,346,435],size:[1147,577] },
 { id:'nam',name:'Miền Nam',title:'Hồn phương Nam',detail:'Áo dài · Đờn ca tài tử · Sông nước',crop:[137,83,369,463],size:[1093,570] },
] as const;
export type Region = typeof regions[number];
export const getRegion=(id:RegionId)=>regions.find(r=>r.id===id)!;
