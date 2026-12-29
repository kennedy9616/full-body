/* silhueta própria: metade direita desenhada, a outra é espelhada */
/* desenho próprio do corpo e dos músculos: [costas?, caminho, nome] */
const SIL='M59.5 31L66 31C66 39 67.5 42.500 73 44.500C82 46.500 89 49 91.500 57C94 64 93.500 72 95.500 80C97.500 88 101.500 96 103 108C104 116 104.500 122 106 128C108.500 134 107.500 143 103.500 143.500C100 143.500 99 136 98.500 130C96.500 121 93 112 90 104C87 96 85.500 86 83.500 74C82 86 77.500 94 77 104C77 112 81 118 82 128C84 142 83 160 79.500 176C78.500 184 82 194 80.500 206C79.500 218 76 230 75.500 240C76 246 81 250 79 253C75 255.500 68 254.500 67 250C67.500 240 66 226 65 212C64 200 66 188 65.500 178C65 164 63 150 60.800 137L59.500 137Z';
const MUSC={peito:[0,'M61 53C68 49.500 76 50 80 54.500C82.500 62 80 70 74 72C68 74 63 72.500 61 69.500Z','Peito'],
ombros:[0,'M79.500 48.500C87 49.500 91 55 91.800 64C91 69.500 88 70 86 68C84.500 60 82 55 78 51.500Z','Ombros'],
biceps:[0,'M86.500 71.500C90 70 93 73 94.200 82C95.500 90 93.500 95.500 90.800 95.500C87.500 91 85.500 80 86.500 71.500Z','Bíceps'],
antebraco:[0,'M92 99C96 97 100 103 101.300 112C102 119 103 124 102.500 127.500C99 126 95 112 92 99Z','Antebraço'],
abdomen:[0,'M61 76H67Q70 76.500 70 79V83Q70 85 68 85H61ZM61 87H68Q70 87 70 89V94Q70 96 68 96H61ZM61 98H68Q70 98 70 100V105Q70 107 68 107H61ZM61 109H69.500C70 116 66 126 61 131ZM72 77.500C76 78 78 77 79 79C78 90 75 96 74.500 104C74 110 72 111 72 107Z','Abdômen'],
quadriceps:[0,'M67 131C72 123 79 125 80.500 134C82 148 80.500 162 77.500 172C74.500 177 69 177 67.500 172C66.500 160 64 146 67 131Z','Coxa, frente'],
canela:[0,'M68 187C74 182 78.500 190 78 204C77.500 216 75 226 73 232C70 226 67 204 68 187Z'],
trapezio:[1,'M61 36C64 40 68 45.500 77 48.500C72 54 66 60 61 78Z','Trapézio'],
costas:[1,'M79 60C82 70 81 80 77 92C74 99 68 102 63 102C62 94 63 84 66 72C69 64 73 58 79 60Z','Costas'],
posterior_ombro:[1,'M79.500 48.500C87 49.500 91 55 91.800 64C91 69.500 88 70 86 68C84.500 60 82 55 78 51.500Z','Ombro, atrás'],
triceps:[1,'M86.500 71.500C90 70 93 73 94.200 82C95.500 90 93.500 95.500 90.800 95.500C87.500 91 85.500 80 86.500 71.500Z','Tríceps'],
antebraco_c:[1,'M92 99C96 97 100 103 101.300 112C102 119 103 124 102.500 127.500C99 126 95 112 92 99Z'],
lombar:[1,'M61 104.500C66 105 71 103 75.500 100C75.500 107 77.500 111 78.500 115C72 113 66 115 61 119Z','Lombar'],
gluteos:[1,'M61 122C67 117 77 117 80.500 126C82.500 136 78 144 71 145C65 145 61 141 61 136Z','Glúteos'],
posterior:[1,'M65 148C71 149 78 147 81.800 143C82.500 156 80.500 166 77.500 176C74 172 72 172 68 177C66 168 65 158 65 148Z','Coxa, atrás'],
panturrilha:[1,'M67 187C70 180 76 180 79 188C81 198 80 208 76.500 217C74 213 72 213 70 217C66 208 65 198 67 187Z','Panturrilha']};
/* músculo dos exercícios que já vinham nas fichas */
const PADRAO={'leg-horizontal':'quadriceps','puxada-triangulo':'costas','supino-inclinado-articulado':'peito','cadeira-flexora':'posterior','voador-inverso':'posterior_ombro','triceps-polia':'triceps','panturrilha-maquina':'panturrilha',prancha:'abdomen',afundo:'gluteos','remada-articulada':'costas','supino-inclinado-halteres':'peito','cadeira-extensora':'quadriceps','biceps-barra':'biceps','elevacao-frontal':'ombros'};
const corpo=(on,back,vb='10 2 100 254')=>{const g=`<path d="${SIL}" fill="var(--corpo)"/>`+Object.entries(MUSC).filter(([,m])=>!!m[0]===!!back).map(([k,m])=>`<path d="${m[1]}" fill="var(--${on.includes(k)?'forca':'musc'})"/>`).join('');
return`<svg viewBox="${vb}" aria-hidden="true"><ellipse cx="60" cy="19" rx="11" ry="14" fill="var(--corpo)"/><g>${g}</g><g transform="matrix(-1 0 0 1 120 0)">${g}</g></svg>`};
const foco=m=>{const y={peito:28,antebraco:78,ombros:22,biceps:46,abdomen:62,quadriceps:116,trapezio:20,costas:44,posterior_ombro:22,triceps:46,lombar:74,gluteos:96,posterior:122,panturrilha:160}[m];return corpo([m],MUSC[m][0],`20 ${y} 80 80`)};
