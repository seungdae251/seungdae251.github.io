import {createThumbnailResolver} from './search-thumbnails.mjs';
import {LITERATURE_GENRES} from '../core.mjs';

// Exact file, size, credit and rights checked on the Commons file pages, 2026-12-17.
const pictures = {
  'p-ho-chi-minh':["Ho_Chi_Minh_-_1946_Portrait.jpg",334,""],
  'p-jfk':["John_F._Kennedy,_White_House_color_photo_portrait.jpg",324,"Cecil W. Stoughton · White House"],
  'p-lbj':["Lyndon_B._Johnson_presidential_portrait.jpg",312,"Arnold Newman · LBJ Library"],
  'p-nixon':["Richard_M._Nixon_30-0316M_original.jpg",316,"White House · NARA 194365"],
  'p-ngo-dinh-diem':["Ngo_Dinh_Diem_-_ARC_542189.jpg",360,"U.S. Air Force · NARA 542189"],
  'p-viet-nguyen':["Viet_Thanh_Nguyen_at_the_2024_Library_of_Congress_National_Book_Festival_in_Washington,_D.C._on_August_24,_2024_(cropped).jpg",332,"Library of Congress Life","CC0 1.0","https://creativecommons.org/publicdomain/zero/1.0/"],
  'p-vuong':["Ocean_vuong_8045064_(48458986647).jpg",187,"slowking4","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],
  'e-danang':["Marines_Wade_Ashore_From_Landing_Craft,_8_March_1965_(28717887503).jpg",151,"USMC Archives","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],
  'e-us-pentagon':["A_female_demonstrator_offers_a_flower_to_military_police_on_guard_at_the_Pentagon_during_an_anti-Vietnam_demonstration._Arlington,_Virginia,_USA.jpg",241,"Albert R. Simpson · U.S. Army"],
  'e-tet':["Marines_raise_the_US_flag_outside_the_Hue_Provincial_Headquarters.jpg",321,"W. F. Dickman · USMC · NARA 127-GVC-83-A371130"],
  'e-evacuation':["USS_Hancock_during_Operation_Frequent_Wind.jpg",176,"Arthur Ritchie · U.S. Navy"]
};

// Additional print ISBNs verified on the publisher pages linked by each record.
// Open Library asks for direct image links, with no mirror or bulk fetching.
const printEditions = {
  'b-sorrow-en':'9780525562849',
  'b-shadow-en':'9781609805074',
  'b-sympathizer-en':'9780802123459'
};

export const reviewedSearchImages = Object.keys(pictures).map(id=>'media/search/'+id+'.jpg');

export function searchImages(ctx, portrait = () => null) {
  const {t, data} = ctx;
  const records = new Map(data.sources.map(s=>[s.id,s]));
  const extras = Object.fromEntries(Object.entries(pictures).map(([id,[file,height,credit,licenseName,licenseUrl]]) => {
    const caption = t('psPhoto_'+id);
    return [id,{type:'image',searchType:id.startsWith('p-')?'people':'events',rights:'approved',
      width:250, height, src:'/media/search/'+id+'.jpg',
      sourceUrl:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),
      alt:caption, caption, credit:credit||t('psUnknownPhoto'),
      licenseName:licenseName||t('psPublicDomain'),licenseUrl:licenseUrl||'https://creativecommons.org/publicdomain/mark/1.0/'}];
  }));
  const local = createThumbnailResolver(ctx, extras);
  return row => {
    const pic=portrait(row)||local(row);
    if (pic || row.type!=='works') return pic;
    const source = records.get(row.id);
    if (!source || source.containerTitle || source.sensitive || source.graphicImage || !LITERATURE_GENRES.includes(source.genre)) return null;
    const isbn=source.isbn || printEditions[row.id];
    if (!/^97[89]\d{10}$/.test(isbn)) return null;
    const alt=t('psCoverImage',{title:source.originalTitle});
    return {src:'https://covers.openlibrary.org/b/isbn/'+isbn+'-S.jpg?default=false',
      source:'https://openlibrary.org/isbn/'+isbn, credit:'Open Library · ISBN '+isbn,
      caption:alt,alt,cover:true};
  };
}
