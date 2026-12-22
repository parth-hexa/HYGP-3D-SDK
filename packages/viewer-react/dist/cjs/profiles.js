"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flatPatternMeshNames = exports.visibleMeshNamesByProductType = exports.allMeshNames = void 0;
exports.isFlatPatternMeshName = isFlatPatternMeshName;
exports.allMeshNames = [
    'Buckle',
    'Cat_Buckle',
    'D_Ring',
    'Green',
    'greenplane',
    'Plane',
    'Red',
    'redplane',
    'Stiches',
    'Tri_Glide',
    'Tri_Glide1',
    'Tri_Glide2',
    'Web',
    'Web_Text',
    'Yellow',
    'yellowplane',
    'Hook',
    'Leash',
    'Martingle',
    'aLink',
    'base1',
    'base1Part',
    'base2',
    'belts',
    'bottom',
    'buckle1',
    'buckle2',
    'dLink',
    'glass',
    'triGlide1',
    'triGlide2',
    'Glass',
    'Base',
    'Stitches',
];
exports.visibleMeshNamesByProductType = {
    ['DOG_COLLAR']: [
        'Buckle',
        'D_Ring',
        // 'Plane',
        'Stiches',
        'Tri_Glide',
        'Web',
        // 'Web_Text',
        'Glass',
    ],
    ['CAT_COLLAR']: [
        'Buckle', // wil toggle buckle later
        'Cat_Buckle',
        'D_Ring',
        // 'Plane',
        'Stiches',
        'Tri_Glide',
        'Web',
        // 'Web_Text',
        'Glass',
    ],
    ['MARTINGALE']: [
        'D_Ring',
        'Martingle',
        'Stiches',
        'Tri_Glide',
        'Tri_Glide1',
        'Tri_Glide2',
        'Web',
        'Web_Text',
    ],
    ['LEASH']: ['Hook', 'Stiches', 'Leash', 'Web_Text'],
    ['BANDANA']: [
        'Base',
        // 'Stitches'
    ],
    ['HARNESS']: [
        'aLink',
        'base1',
        'base1Part',
        'base2',
        'belts',
        'bottom',
        'buckle1',
        'buckle2',
        'dLink',
        'glass',
        'triGlide1',
        'triGlide2',
    ],
};
// Flat artwork meshes shown in the pattern-only (orthographic) view.
exports.flatPatternMeshNames = [
    'Red',
    'Yellow',
    'Green',
    'greenplane',
    'yellowplane',
    'redplane',
];
function isFlatPatternMeshName(name) {
    return exports.flatPatternMeshNames.includes(name);
}
//# sourceMappingURL=profiles.js.map