import { writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  IconBolt, IconCheck, IconX, IconChevronDown, IconChevronUp, IconCircle, IconFileCertificate, IconFlag, IconGavel, IconGripVertical, IconLock,
  IconSettings, IconSkull, IconSparkles, IconSwords,
} from '@tabler/icons-react';

const icons = {
  bolt: IconBolt,
  check: IconCheck,
  close: IconX,
  grip: IconGripVertical,
  up: IconChevronUp,
  down: IconChevronDown,
  milestone: IconCircle,
  treaty: IconFileCertificate,
  law: IconGavel,
  flag: IconFlag,
  lock: IconLock,
  settings: IconSettings,
  death: IconSkull,
  birth: IconSparkles,
  conflict: IconSwords,
};
const markup = Object.fromEntries(Object.entries(icons).map(([name, Icon]) =>
  [name, renderToStaticMarkup(createElement(Icon, { size: 17, stroke: 1.65 }))],
));
await writeFile(new URL('../dist/study-icons.js', import.meta.url), 'export default ' + JSON.stringify(markup) + ';\n');
