// Writes build-resources/license.txt (shown on the installer's licence page): a short Japanese note + the GPL text.
import {readFileSync,writeFileSync} from 'node:fs';
const note=`ATELIER CAD はフリーソフトウェアです。
GNU General Public License v3（またはそれ以降のバージョン）のもとで、使用・改変・再配布できます。
ATELIER CAD で作った図面やデータは、このライセンスの影響を受けません。

本ソフトウェアは無保証です。図面・書き出したデータの寸法は、加工・発注の前に必ずご自身で確認してください。

ソースコード：https://github.com/Akito0724/ATELIER-CAD

以下はライセンスの原文です。
------------------------------------------------------------------------

`;
writeFileSync(new URL('../build-resources/license.txt',import.meta.url),'﻿'+note.replace(/\n/g,'\r\n')+readFileSync(new URL('../LICENSE',import.meta.url),'utf8').replace(/\r?\n/g,'\r\n'));
