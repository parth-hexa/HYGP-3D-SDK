export declare const allMeshNames: readonly ["Buckle", "Cat_Buckle", "D_Ring", "Green", "greenplane", "Plane", "Red", "redplane", "Stiches", "Tri_Glide", "Tri_Glide1", "Tri_Glide2", "Web", "Web_Text", "Yellow", "yellowplane", "Hook", "Leash", "Martingle", "aLink", "base1", "base1Part", "base2", "belts", "bottom", "buckle1", "buckle2", "dLink", "glass", "triGlide1", "triGlide2", "Glass", "Base", "Stitches"];
export type MeshName = (typeof allMeshNames)[number];
export declare const visibleMeshNamesByProductType: {
    readonly DOG_COLLAR: readonly ["Buckle", "D_Ring", "Stiches", "Tri_Glide", "Web", "Glass"];
    readonly CAT_COLLAR: readonly ["Buckle", "Cat_Buckle", "D_Ring", "Stiches", "Tri_Glide", "Web", "Glass"];
    readonly MARTINGALE: readonly ["D_Ring", "Martingle", "Stiches", "Tri_Glide", "Tri_Glide1", "Tri_Glide2", "Web", "Web_Text"];
    readonly LEASH: readonly ["Hook", "Stiches", "Leash", "Web_Text"];
    readonly BANDANA: readonly ["Base"];
    readonly HARNESS: readonly ["aLink", "base1", "base1Part", "base2", "belts", "bottom", "buckle1", "buckle2", "dLink", "glass", "triGlide1", "triGlide2"];
};
export type ProductMeshNameMap = {
    [K in keyof typeof visibleMeshNamesByProductType]: (typeof visibleMeshNamesByProductType)[K][number];
};
export declare const flatPatternMeshNames: readonly ["Red", "Yellow", "Green", "greenplane", "yellowplane", "redplane"];
export type FlatPatternMeshName = (typeof flatPatternMeshNames)[number];
export declare function isFlatPatternMeshName(name: string): name is FlatPatternMeshName;
