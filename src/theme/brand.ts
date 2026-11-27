// Brand and status are explicit hex per scheme: systemRed changes between iOS
// versions and is nobody's brand. Values from DESIGN.md section 2 (brand Agua,
// decision closed on 27/11 -- the former #e74747 is gone from the app).
//
// Changing the brand must not move "Aberta", "Em preparo" or "Cancelado", so
// status tokens live beside it and never derive from it.
//
// mediaScrim and inkOnMedia are the same value in both schemes on purpose: they
// sit on top of a photograph, which has no scheme. The contrast ruler cannot
// measure them -- the background is whatever the seller photographed -- so the
// scrim is what guarantees the glyph, not the token pair.
export const brand = {
  light: {
    brand: '#1F6E68',
    inkOn: '#FFFFFF',
    brandSoft: '#E6F5F2',
    ok: '#237C40',
    okSoft: '#E8F8EA',
    wait: '#9A5A00',
    waitSoft: '#FFF0E2',
    go: '#3E5CC3',
    goSoft: '#ECF3FF',
    stop: '#B6322B',
    stopSoft: '#FFEDEA',
    gold: '#AC8211',
    mediaScrim: 'rgba(0,0,0,0.45)',
    inkOnMedia: '#FFFFFF',
  },
  dark: {
    brand: '#7FD2C6',
    inkOn: '#04211E',
    brandSoft: '#123531',
    ok: '#6BD586',
    okSoft: '#19341F',
    wait: '#F9B64F',
    waitSoft: '#3B290C',
    go: '#90AEFE',
    goSoft: '#222B46',
    stop: '#FB8274',
    stopSoft: '#42221E',
    gold: '#E7B643',
    mediaScrim: 'rgba(0,0,0,0.45)',
    inkOnMedia: '#FFFFFF',
  },
} as const;

export type BrandToken = keyof (typeof brand)['light'];
