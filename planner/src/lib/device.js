// 폰처럼 좁은 화면인지. 북마크는 PC에서만 되니까, 폰에서는 다른 방법을 먼저 보여 줄 때 씀
export const isPhone = () => window.matchMedia?.("(max-width: 640px)").matches ?? false;
