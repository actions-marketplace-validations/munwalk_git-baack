// 날짜와 시간대로 계절 정하기 (SPEC 3-6)
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

// 적도 남쪽의 시간대. IANA의 zone.tab에서 위도가 음수인 곳과, backward에 있는 그곳의 옛 이름이다.
// Australia/와 Antarctica/는 모두 남쪽이라 아래에서 앞부분만 본다
const SOUTH: Record<string, string> = {
  africa:
    'Blantyre Brazzaville Bujumbura Dar_es_Salaam Gaborone Harare Johannesburg Kigali Kinshasa Luanda Lubumbashi Lusaka Maputo Maseru Mbabane Nairobi Windhoek',
  america:
    'Araguaina Asuncion Bahia Belem Buenos_Aires Campo_Grande Catamarca Cordoba Coyhaique Cuiaba Eirunepe Fortaleza Guayaquil Jujuy La_Paz Lima Maceio Manaus Mendoza Montevideo Noronha Porto_Acre Porto_Velho Punta_Arenas Recife Rio_Branco Rosario Santarem Santiago Sao_Paulo',
  asia: 'Dili Jakarta Jayapura Makassar Pontianak Ujung_Pandang',
  atlantic: 'South_Georgia St_Helena Stanley',
  indian: 'Antananarivo Chagos Christmas Cocos Comoro Kerguelen Mahe Mauritius Mayotte Reunion',
  pacific:
    'Apia Auckland Bougainville Chatham Easter Efate Enderbury Fakaofo Fiji Funafuti Galapagos Gambier Guadalcanal Kanton Marquesas Nauru Niue Norfolk Noumea Pago_Pago Pitcairn Port_Moresby Rarotonga Samoa Tahiti Tongatapu Wallis',
  us: 'Samoa',
};
const SOUTH_AREAS = /^(antarctica|australia|america\/argentina|brazil|chile)\/|^nz(-chat)?$/;
const SOUTH_ZONES = new Set(
  Object.entries(SOUTH).flatMap(([area, cities]) => cities.split(' ').map((city) => `${area}/${city.toLowerCase()}`)),
);

export function isSouth(timezone: string): boolean {
  const zone = timezone.toLowerCase();
  return SOUTH_AREAS.test(zone) || SOUTH_ZONES.has(zone);
}

/** 3–5월은 봄, 6–8월은 여름, 9–11월은 가을, 12–2월은 겨울. 남쪽은 반대다 */
export function seasonOn(today: string, timezone: string): Season {
  const month = Number(today.slice(5, 7));
  const north = Math.floor((month + 9) / 3) % 4; // 3월이 0
  return SEASONS[(north + (isSouth(timezone) ? 2 : 0)) % 4]!;
}
