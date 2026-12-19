import {incidentEvidence} from '../massacre-evidence.mjs';

function comparison(from, to, sourceIds, ko, vi, en) {
  return {from, to, sourceIds, note: {ko, vi, en}};
}

const comparisons = [
  comparison('e-kr-june3', 'e-kr-treaty', ['c-nak-june3', 'c-nikh-treaty'],
    '1964년 한일회담에 반대한 시위부터 읽고, 이듬해 양국이 어떤 조약에 서명했는지 살펴보세요.',
    'Đọc về cuộc biểu tình phản đối đàm phán Hàn–Nhật năm 1964, rồi xem hai nước ký hiệp ước gì vào năm sau.',
    'Start with the 1964 protests against Korea–Japan talks, then see what treaty the two countries signed the following year.'),
  comparison('e-kr-treaty', 'e-kr-combat-consent', ['c-nikh-treaty', 'kr-kdemo-debate'],
    '한일기본조약 서명 뒤 비준에 반대한 야당 의원들이 사퇴서를 냈습니다. 이어진 전투부대 파견 표결에는 여당 의원들만 참석했습니다.',
    'Sau lễ ký hiệp ước Hàn–Nhật, các nghị sĩ đối lập phản đối việc phê chuẩn đã nộp đơn từ chức. Chỉ nghị sĩ đảng cầm quyền dự cuộc bỏ phiếu sau đó về việc đưa quân chiến đấu sang Việt Nam.',
    'After the Korea–Japan treaty was signed, opposition lawmakers who opposed ratification submitted their resignations. Only ruling-party members attended the subsequent vote on sending combat troops.'),
  comparison('e-kr-combat-consent', 'e-kr-press', ['kr-kdemo-debate', 'c-donga-1965'],
    '국회 표결 이튿날 동아일보 지면 목록에 파병 준비 기사가 나옵니다. 목록에서 발행일과 제목을 확인할 수 있습니다.',
    'Mục lục báo Dong-A Ilbo hôm sau cuộc bỏ phiếu của Quốc hội có bài về việc chuẩn bị đưa quân đi. Mục lục cho biết ngày phát hành và nhan đề.',
    'The Dong-A Ilbo index lists a story on deployment preparations the day after the parliamentary vote. The index supplies the date and headline.'),
  comparison('e-kr-press', 'e-kr-july4', ['c-donga-1965', 'c-donga-1972'],
    '동아일보 지면 목록으로 파병 준비와 남북공동성명이 각각 언제 보도됐는지 확인할 수 있습니다. 두 기사의 본문은 검토하지 않았습니다.',
    'Mục lục Dong-A Ilbo cho biết ngày đưa tin về việc chuẩn bị đưa quân đi và về tuyên bố chung liên Triều. Ban biên tập chưa đọc toàn văn hai bài.',
    'The Dong-A Ilbo indexes date the coverage of deployment preparations and of the inter-Korean statement. The archive has yet to review the full articles.'),
  comparison('e-kr-june3', 'e-kr-yushin', ['c-nak-june3', 'c-nak-yushin'],
    '1964년에는 한일회담 반대 시위가 확대되자 서울에, 1972년에는 10월 특별선언으로 비상계엄이 선포됐습니다. 두 선포의 배경을 비교해 보세요.',
    'So sánh hoàn cảnh ban bố thiết quân luật tại Seoul khi biểu tình phản đối đàm phán Hàn–Nhật lan rộng năm 1964 với hoàn cảnh của tuyên bố đặc biệt tháng 10 năm 1972.',
    'Compare the declaration of martial law in Seoul as protests against Korea–Japan talks grew in 1964 with the declaration in the October 1972 presidential address.'),
  comparison('e-quang-duc', 'e-kr-labor', ['ph-browne', 'c-kdemo-labor'],
    '두 항거에서 당사자들이 요구한 권리를 살펴보세요. 사이공에서는 종교의 자유를, 평화시장에서는 근로기준법 준수를 요구했습니다.',
    'Hãy xem mỗi cuộc phản kháng đòi hỏi quyền gì. Tại Sài Gòn, yêu cầu là tự do tôn giáo. Tại chợ Pyeonghwa, đó là thi hành Luật Tiêu chuẩn Lao động.',
    'Compare the demands behind two protests. The protest in Saigon called for religious freedom and the one at Pyeonghwa Market called for enforcement of labor standards.'),
  comparison('e-kr-return', 'e-kr-withdrawal', ['c-nak-return', 'kr-aks-deployment', 'op-dragon-defense-statistics'],
    '2월 23일 백마부대 본진이 돌아온 뒤에도 철수는 계속됐습니다. 마지막 후발대가 귀환한 날은 3월 23일입니다.',
    'Việc rút quân vẫn tiếp diễn sau khi lực lượng chính của Sư đoàn Bạch Mã về nước ngày 23 tháng 2. Đoàn cuối cùng trở về ngày 23 tháng 3.',
    'The withdrawal continued after the main White Horse contingent returned on 23 February. The last group came home on 23 March.'),
  comparison('e-us-ann-arbor', 'e-us-teachin', ['us-michigan-teachin', 'c-nara-middle'],
    '1965년 봄 미국 대학에서 베트남전을 두고 어떤 토론이 열렸을까요? 3월 앤아버의 밤샘 토론과 5월 버클리 티치인을 차례로 읽어 보세요.',
    'Các trường đại học Mỹ thảo luận về chiến tranh Việt Nam ra sao vào mùa xuân 1965? Bắt đầu với cuộc thảo luận thâu đêm tại Ann Arbor tháng 3, rồi đến Berkeley tháng 5.',
    'How did US campuses debate the war in spring 1965? Start with the overnight discussion in Ann Arbor in March, then read about the Berkeley teach-in in May.'),
  comparison('e-us-kent', 'e-us-jackson', ['en-kent-may4', 'us-jackson-1970'],
    '켄트주립대 총격에 항의하는 움직임 속에서 잭슨주립대 총격이 일어났습니다. 잭슨주립대의 기록은 인종차별과 경찰의 위협도 함께 짚습니다.',
    'Vụ nổ súng ở Jackson State diễn ra giữa các cuộc phản đối vụ Kent State. Tường thuật của Jackson State còn đề cập đến nạn phân biệt chủng tộc và sự đe dọa của cảnh sát.',
    'The Jackson State shootings occurred amid protests over Kent State. Jackson State’s account also identifies racism and police intimidation.'),
  comparison('e-us-kerry', 'e-us-veterans', ['us-kerry-authentication', 'c-nara-late'],
    '참전군인들은 4월 22일에는 상원 증언으로, 이튿날에는 의사당 앞 메달 반환으로 반전의 뜻을 밝혔습니다.',
    'Các cựu chiến binh phản đối chiến tranh qua lời điều trần tại Thượng viện ngày 22 tháng 4 và việc trả lại huy chương trước Điện Capitol hôm sau.',
    'Veterans expressed opposition to the war through Senate testimony on 22 April and a medal protest at the Capitol the next day.'),
  comparison('e-us-papers', 'e-us-papers-ruling', ['evsrc-papers-release', 'us-papers-decision'],
    '뉴욕타임스의 보도에 이어 대법원이 다룬 쟁점은 정부가 보도를 미리 막을 근거를 충분히 제시했느냐였습니다.',
    'Sau khi The New York Times đăng tin, Tòa án Tối cao xem xét liệu chính phủ đã đưa ra đủ căn cứ để ngăn báo chí đăng tải trước khi xuất bản hay chưa.',
    'After The New York Times began publishing the papers, the Supreme Court considered whether the government had justified blocking publication in advance.'),
  comparison('e-geneva', 'e-geneva-refugees', ['evsrc-geneva-civilians', 'mem-geneva'],
    '1954년 제네바 정전협정은 두 구역 사이의 민간인 이동을 다뤘습니다. 1979년 제네바 회의에서는 동남아 난민의 임시 보호와 제3국 정착을 논의했습니다.',
    'Hiệp định đình chiến Genève năm 1954 đề cập đến việc dân thường di chuyển giữa hai vùng. Hội nghị Genève năm 1979 bàn về bảo hộ tạm thời và tái định cư người tị nạn Đông Nam Á ở nước thứ ba.',
    'The 1954 Geneva ceasefire addressed civilian movement between two zones. The 1979 Geneva meeting considered temporary protection and third-country resettlement for refugees in Southeast Asia.'),
  comparison('e-saigon-execution', 'e-victory-smile', ['ph-adams', 'ph-smile', 'ph-smile-memory'],
    '두 보도사진에서 촬영자와 촬영 시점을 확인해 보세요. AP는 사이공 사진의 촬영자를 밝히지만, ‘승리의 미소’의 법정 사진은 촬영자 이름이 확인되지 않았습니다.',
    'Đối chiếu tác giả và thời điểm chụp hai bức ảnh báo chí. AP nêu tên người chụp ảnh tại Sài Gòn. Tên người chụp “Nụ cười chiến thắng” ở tòa vẫn chưa được xác minh.',
    'Compare the credits and dates of two press photographs. AP names the photographer in Saigon. The archive has yet to identify the photographer behind the courtroom image known as “The Smile of Victory.”'),
  comparison('e-us-farmers-helicopters', 'e-us-mylai-recording', ['mem-le-exhibit', 'arc-mylai-folkways'],
    '설치 작품의 영상에서는 주민들이 헬리콥터를 기억하고, 오페라에서는 조종사의 기억이 노래가 됩니다. 두 작품에서 누구의 목소리가 들리는지 비교해 보세요.',
    'Trong video của tác phẩm sắp đặt, người dân nhớ lại những chiếc trực thăng. Trong opera, ký ức của phi công thành lời ca. Hãy so sánh tiếng nói trong hai tác phẩm.',
    'Villagers recall helicopters in the installation’s video. The opera turns a pilot’s memories into song. Compare whose voices each work brings forward.'),
  comparison('e-kr-phong-exhibition', 'e-kr-vietnam-pieta', ['press-tuoitre-phong-exhibition', 'mem-pieta-khan'],
    '서울의 전시는 사진에 두 마을 주민의 증언을 더했습니다. 제주에서는 어머니와 아기의 모습을 조각으로 새겨 민간인 희생자를 기렸습니다.',
    'Triển lãm ở Seoul đặt các bức ảnh cạnh lời kể của người dân hai thôn. Tại Jeju, hình tượng mẹ và con được tạc thành tượng để tưởng niệm các nạn nhân dân sự.',
    'The Seoul exhibition paired photographs with accounts from two villages. On Jeju, a sculpture of a mother and child commemorated civilian victims.'),
  comparison('e-thanh-phong', 'e-son-thang', ['v-thanh-phong-interviews', 'v-son-thang-marine-law', 'v-son-thang-mlr'],
    '타인퐁에는 서로 다른 참전군인의 진술이 남았습니다. 선탕에서는 군법사 발췌문과 서평 도입부를 확인했습니다. 두 사건 모두 이 자료만으로 개인의 유무죄를 판단하기 어렵습니다.',
    'Lời kể của các cựu binh về Thạnh Phong khác nhau. Với Sơn Thắng, nhóm biên tập đã đọc trích đoạn quân pháp và phần mở đầu một bài điểm sách. Các tư liệu này chưa đủ để kết luận về tội trạng từng người.',
    'Veterans gave conflicting accounts of Thạnh Phong. For Sơn Thắng the archive reviewed a military law excerpt and a book review’s introduction. These materials leave individual verdicts unresolved.'),
  comparison('e-chap-le', 'e-duy-trinh', ['arc-chap-le-families', 'arc-ninhhoa-history', 'kv-157941382', 'kv-157941154'],
    '쩝레의 면담과 지방사는 사건일을 다르게 적고, 주이찐의 위령비와 증언 기록은 연도가 다릅니다. 각 기록의 정렬일과 다른 날짜를 함께 살펴보세요.',
    'Phỏng vấn và địa chí ghi ngày khác nhau ở Chấp Lễ. Tại Duy Trinh, bia tưởng niệm và lời chứng khác nhau về năm. Hãy đối chiếu mốc dùng để sắp xếp với các mốc còn lại.',
    'Interviews and local history differ on the day at Chấp Lễ. A memorial and testimony differ on the year at Duy Trinh. Compare each sorting date with its alternatives.'),
  comparison('e-kim-tai', 'e-vuon-kien', ['arc-gialai-kimtai', 'mem-vuon-kien'],
    '낌따이에서는 집터가 집단묘와 추모 공간이 됐습니다. 꽝허우에서는 유족이 방공호 자리에 세운 위령비의 내력을 읽을 수 있습니다.',
    'Ở Kim Tài, nền nhà trở thành mộ tập thể và nơi tưởng niệm. Tại Quảng Hậu, thân nhân kể lại việc dựng bia ở nơi từng có căn hầm.',
    'At Kim Tài a house site became a collective grave and memorial. At Quảng Hậu, relatives described the memorial they built at the shelter site.'),
  comparison('e-tinh-tho', 'e-go-mai-hoa-my', ['arc-sontinh-sites', 'mem-phu-yen-inventory'],
    '띤토 유적 목록은 논과 마당을 서로 다른 촌에 둡니다. 호아미에서도 고마이와 혼딘이 별도 장소로 등재돼 있습니다. 마을 이름 아래 어떤 장소가 묶였는지 살펴보세요.',
    'Danh mục di tích Tịnh Thọ ghi thửa ruộng và khu vườn ở hai thôn khác nhau. Tại Hòa Mỹ, Gò Mai và Hòn Đình cũng là hai địa điểm riêng. Hãy xem mỗi địa danh bao gồm những nơi nào.',
    'The Tịnh Thọ inventory places the field and yard in different hamlets. In Hòa Mỹ, Gò Mai and Hòn Đình have separate entries. Check which sites fall under each place name.'),
  comparison('e-my-long', 'e-ganh-da-vung-bau', ['kv-157941199', 'kv-157941122', 'kv-157941156', 'kv-157941155'],
    '미롱에서는 젖먹이 때 어머니를 잃은 유족이 가족의 기억을 전합니다. 가인다·붕버우에서는 생존자와 그 어머니, 증조할아버지의 기록을 함께 읽을 수 있습니다.',
    'Tại Mỹ Long, một người mất mẹ khi còn ẵm ngửa kể lại ký ức gia đình. Tại Gành Đá – Vũng Bầu, có thể đọc cùng nhau hồ sơ người sống sót, mẹ và cụ của ông.',
    'At Mỹ Long a relative who lost his mother in infancy passes on family memory. At Gành Đá–Vũng Bầu, read the records of a survivor, his mother and his great-grandfather together.'),
  comparison('e-cam-an', 'e-duy-nghia-nho', ['kv-157941389', 'kv-157941400', 'kv-157941398', 'kv-157941139'],
    '껌안과 뇨의 방공호 기록을 읽을 때 유해를 모신 공동묘지와 원래 자리에 남긴 비석 또는 사당의 위치를 구분해 보세요.',
    'Khi đọc về Cẩm An và hầm ông Nho, hãy phân biệt nghĩa trang nơi cải táng hài cốt với bia hoặc miếu tại địa điểm cũ.',
    'In the accounts of Cẩm An and the Nho shelter, distinguish the cemetery where remains were reburied from the memorial stone or shrine at the original site.'),
  comparison('e-tran-thi-to-house', 'e-vuon-kien', ['kv-157941415', 'mem-vuon-kien'],
    '쩐티또의 집 기록은 마당과 방공호의 피해를 따로 적습니다. 끼엔의 방공호 기록에서는 다른 곳에서 옮겨 온 유해까지 포함한 수치가 나옵니다.',
    'Hồ sơ nhà bà Trần Thị Tố ghi riêng số người thiệt mạng ở sân và trong hầm. Hồ sơ Vườn Kiến còn có số liệu tính cả hài cốt chuyển từ nơi khác về.',
    'The record of the Trần Thị Tố house counts deaths in the yard and shelter separately. The Vườn Kiến account also gives a figure that includes remains moved from elsewhere.'),
  comparison('e-tran-ke-dien-ban', 'e-duy-hai-dang-so', ['kv-157941148', 'arc-hani-dang-so', 'kv-157941399'],
    '두 유족 모두 사건 당시 마을 밖에 있었습니다. 한 사람은 위령비 없이 가족을 기억했고, 다른 한 사람은 가족묘에 두 언어로 가족사를 남겼습니다.',
    'Cả hai thân nhân đều ở xa làng khi sự việc xảy ra. Một người tưởng nhớ gia đình dù không có bia, người kia ghi lại gia sử bằng hai thứ tiếng trên mộ gia đình.',
    'Both relatives were away from their villages at the time. One remembered his family without a memorial stone. The other recorded his family’s history in two languages on their grave.'),
  comparison('e-dam-ba-o', 'e-ganh-ca', ['kv-157941442', 'press-ganhca-graves'],
    '담바오의 묘지 안내는 이웃 마을 주민도 함께 묻혔다고 전합니다. 가인까의 생존자는 가족이 어느 무덤에 묻혔는지 확인하지 못했습니다.',
    'Tư liệu nghĩa trang Đám Bà Ó cho biết có cả người làng bên được chôn tại đây. Ở Gành Cả, người sống sót chưa xác định được mộ của người thân.',
    'The Đám Bà Ó cemetery account includes people from a neighboring village. At Gành Cả, a survivor could not identify her relatives’ graves.'),
  comparison('e-hoa-tay', 'e-ha-tay', ['mem-hoa-tay-60', 'mem-son-tinh-inventory', 'kv-157941392'],
    '선띤의 60주기 추모 보도는 이름이 비슷한 두 마을의 사건을 구분합니다. 정렬일은 호아떠이가 11월 14일, 하떠이가 11월 26일입니다.',
    'Tin tưởng niệm 60 năm ở Sơn Tịnh phân biệt hai địa danh có tên gần giống nhau. Mốc sắp xếp là ngày 14 tháng 11 cho Hòa Tây và 26 tháng 11 cho Hà Tây.',
    'The Sơn Tịnh anniversary notice distinguishes two places with similar names. The archive sorts Hòa Tây under 14 November and Hà Tây under 26 November.'),
  comparison('e-duy-nghia-hanh', 'e-duy-nghia-memorial-2017', ['kv-157941384', 'kv-157941402'],
    '하인의 방공호 희생자들은 2017년 합동 위령관에도 기록됐습니다. 한 방공호의 기록과 네 지역을 포괄하는 추모 명단의 범위를 구분해 보세요.',
    'Nạn nhân ở hầm bà Hảnh còn được ghi tên tại nhà tưởng niệm chung năm 2017. Hãy phân biệt phạm vi của một căn hầm với danh sách tưởng niệm ở bốn địa phương.',
    'Victims at the Hảnh shelter are also recorded at the 2017 joint memorial. Distinguish the record of one shelter from the memorial list covering four localities.'),
];

function chronological(first, second) {
  return first.date.localeCompare(second.date) || first.id.localeCompare(second.id);
}

function addMember(groups, key, member) {
  if (!groups.has(key)) groups.set(key, new Set());
  groups.get(key).add(member);
}

const materialOnly = 3;
const suggestedLength = 5;

function priority(link) {
  if (link.relations.length) return 0;
  if (link.context) return 1;
  if (link.personIds.length) return 2;
  return materialOnly;
}

export function buildStoryLinks(data) {
  const events = new Map(data.events.map(event => [event.id, event]));
  const people = new Map(data.people.map(person => [person.id, person]));
  const sources = new Map(data.sources.map(source => [source.id, source]));
  const bySource = new Map();
  const byPerson = new Map();
  const eventPeople = new Map();
  const credits = new Map();
  const neighbors = new Map(data.events.map(event => [event.id, new Map()]));

  function connect(from, to, evidence) {
    if (from === to || !events.has(from) || !events.has(to)) return;
    let link = neighbors.get(from).get(to);
    if (!link) {
      link = {relations: [], personIds: [], sourceIds: []};
      neighbors.get(from).set(to, link);
      neighbors.get(to).set(from, link);
    }
    evidence(link);
  }

  function connectGroups(groups, key) {
    for (const [memberId, group] of groups) {
      const ids = [...group];
      for (const [position, from] of ids.entries()) {
        for (const to of ids.slice(position + 1)) {
          connect(from, to, link => link[key].push(memberId));
        }
      }
    }
  }

  for (const event of data.events) {
    const personIds = new Set(event.people);
    eventPeople.set(event.id, personIds);
    const materialIds = new Set(event.sourceIds);
    for (const evidence of incidentEvidence(data, event)) {
      if (evidence.personId) personIds.add(evidence.personId);
      if (evidence.materialId) materialIds.add(evidence.materialId);
    }
    for (const id of materialIds) {
      if (sources.has(id)) addMember(bySource, id, event.id);
    }
  }

  for (const source of data.sources) {
    for (const id of source.relatedEventIds || []) {
      if (events.has(id)) addMember(bySource, source.id, id);
    }
    for (const personId of source.creatorIds || []) {
      if (!credits.has(personId)) credits.set(personId, new Map());
      for (const eventId of bySource.get(source.id) || []) {
        addMember(credits.get(personId), eventId, source.id);
        eventPeople.get(eventId).add(personId);
      }
    }
  }

  for (const [eventId, personIds] of eventPeople) {
    for (const id of personIds) {
      if (people.has(id)) addMember(byPerson, id, eventId);
    }
  }
  for (const relation of data.relations) {
    connect(relation.from, relation.to, link => link.relations.push(relation));
  }
  for (const context of comparisons) {
    if (context.sourceIds.every(id => sources.has(id))) {
      connect(context.from, context.to, link => { link.context = context; });
    }
  }
  connectGroups(byPerson, 'personIds');
  connectGroups(bySource, 'sourceIds');

  function sourceScope(link) {
    return Math.min(events.size + 1, ...link.sourceIds.map(id => bySource.get(id).size));
  }

  function readingOrder(anchor) {
    const sameTrack = event => event.timeline === anchor.timeline && event.mapCategory === anchor.mapCategory;
    const yearDistance = event => Math.abs(Number(event.date.slice(0, 4)) - Number(anchor.date.slice(0, 4)));
    return (first, second) => priority(first) - priority(second)
      || sourceScope(first) - sourceScope(second)
      || Number(sameTrack(second.event)) - Number(sameTrack(first.event))
      || yearDistance(first.event) - yearDistance(second.event)
      || chronological(first.event, second.event);
  }

  const ordered = new Map();
  const stats = {events: events.size, connected: 0, direct: 0, archival: 0, contextOnly: 0, pairs: 0, contexts: 0};
  for (const [id, links] of neighbors) {
    const rows = Array.from(links, ([otherId, link]) => ({event: events.get(otherId), ...link}));
    rows.sort(readingOrder(events.get(id)));
    ordered.set(id, rows);
    if (rows.length) stats.connected++;
    if (rows.some(row => row.relations.length)) stats.direct++;
    if (rows.some(row => row.relations.length || row.personIds.length || row.sourceIds.length)) stats.archival++;
    for (const row of rows) {
      if (id < row.event.id) {
        stats.pairs++;
        if (row.context) stats.contexts++;
      }
    }
  }
  stats.contextOnly = stats.connected - stats.archival;

  function eventsForPerson(id) {
    return Array.from(byPerson.get(id) || [], eventId => events.get(eventId)).sort(chronological);
  }

  function route(id) {
    if (!events.has(id)) return eventsForPerson(id);
    const steps = [events.get(id)];
    for (const link of ordered.get(id)) {
      if (steps.length >= suggestedLength && priority(link) === materialOnly) break;
      steps.push(link.event);
    }
    return steps.sort(chronological);
  }

  return {
    stats, route, eventsForPerson,
    related: id => ordered.get(id) || [],
    peopleForEvent: id => Array.from(eventPeople.get(id) || [], personId => people.get(personId)).filter(Boolean),
    creatorSources: (personId, eventId) => [...credits.get(personId)?.get(eventId) || []],
  };
}
