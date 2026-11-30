// The languages the multilingual Whisper model was trained on.
const codes = ('en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su yue').split(' ');

/** Shown first, as the ones most likely to be wanted here. */
const common = ['en', 'te', 'hi', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'ur'];

const names = new Intl.DisplayNames(['en'], { type: 'language' });
const named = (code: string) => ({ code, name: names.of(code === 'jw' ? 'jv' : code) ?? code });

export const commonLanguages = common.map(named);
export const otherLanguages = codes.filter((c) => !common.includes(c)).map(named).sort((a, b) => a.name.localeCompare(b.name));
