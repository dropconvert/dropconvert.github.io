// What the page says in each language: English | Spanish | French | German | Portuguese, one phrase a line, as in the desktop
// app's languages.txt (the same wording where both have the phrase). {} is something filled in. A phrase that's missing shows in English.
"use strict";
const LANGS = { en: "English", es: "Español", fr: "Français", de: "Deutsch", pt: "Português" };
const SAID = `
Add your files|Añade tus archivos|Ajoutez vos fichiers|Dateien hinzufügen|Adicione seus arquivos
Your files stay on this phone. Nothing is uploaded.|Tus archivos se quedan en este teléfono. No se sube nada.|Vos fichiers restent sur ce téléphone. Rien n'est envoyé.|Deine Dateien bleiben auf diesem Handy. Nichts wird hochgeladen.|Seus arquivos ficam neste celular. Nada é enviado.
Your files stay on this computer. Nothing is uploaded.|Tus archivos se quedan en este ordenador. No se sube nada.|Vos fichiers restent sur cet ordinateur. Rien n'est envoyé.|Deine Dateien bleiben auf diesem Computer. Nichts wird hochgeladen.|Seus arquivos ficam neste computador. Nada é enviado.
FREE \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 OPEN SOURCE|GRATIS \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 CÓDIGO ABIERTO|GRATUIT \u00a0·\u00a0 HORS LIGNE \u00a0·\u00a0 OPEN SOURCE|GRATIS \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 OPEN SOURCE|GRÁTIS \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 CÓDIGO ABERTO
Photos to PDF|Fotos a PDF|Photos en PDF|Fotos zu PDF|Fotos para PDF
Many photos, one PDF|Muchas fotos, un PDF|Plusieurs photos, un PDF|Viele Fotos, ein PDF|Várias fotos, um PDF
Merge|Unir|Fusionner|Verbinden|Juntar
Join PDFs into one|Une varios PDF en uno|Réunit des PDF en un seul|Macht aus mehreren PDFs eins|Junta vários PDFs em um
Split|Dividir|Diviser|Aufteilen|Dividir
Take out pages, or split it up|Saca páginas o sepáralo|Sortez des pages, ou séparez-les|Seiten herausnehmen oder trennen|Tire páginas ou separe tudo
Convert images|Convertir imágenes|Convertir des images|Bilder umwandeln|Converter imagens
PNG, JPG, HEIC or PDF pages|PNG, JPG, HEIC o páginas de PDF|PNG, JPG, HEIC ou pages de PDF|PNG, JPG, HEIC oder PDF-Seiten|PNG, JPG, HEIC ou páginas de PDF
Choose pictures or a PDF|Elige imágenes o un PDF|Choisissez des images ou un PDF|Bilder oder ein PDF wählen|Escolha imagens ou um PDF
PNG, JPG, HEIC, or the pages of a PDF|PNG, JPG, HEIC o las páginas de un PDF|PNG, JPG, HEIC, ou les pages d'un PDF|PNG, JPG, HEIC oder die Seiten eines PDFs|PNG, JPG, HEIC ou as páginas de um PDF
Drop pictures or a PDF here|Suelta aquí imágenes o un PDF|Déposez des images ou un PDF ici|Bilder oder ein PDF hier ablegen|Solte imagens ou um PDF aqui
Pictures|Imágenes|Images|Bilder|Imagens
Picture|Imagen|Image|Bild|Imagem
Convert to|Convertir a|Convertir en|Umwandeln in|Converter para
Original|Original|D'origine|Original|Original
Picture size|Tamaño de imagen|Taille des images|Bildgröße|Tamanho da imagem
PDF quality|Calidad del PDF|Qualité du PDF|PDF-Qualität|Qualidade do PDF
See-through parts turn white in a JPG.|Lo transparente queda blanco en un JPG.|Les parties transparentes deviennent blanches en JPG.|Durchsichtige Stellen werden in JPG weiß.|Partes transparentes ficam brancas em JPG.
It's a {} already, so it's saved as it is.|Ya es {}, así que se guarda tal cual.|C'est déjà un {} : il est enregistré tel quel.|Ist schon {} und wird unverändert gespeichert.|Já é {}, então é salva como está.
They're all {} already, so they're saved as they are.|Ya son {}, así que se guardan tal cual.|Ce sont déjà des {} : ils sont enregistrés tels quels.|Sind alle schon {} und werden unverändert gespeichert.|Já são {}, então são salvas como estão.
Each keeps its own name|Cada una conserva su nombre|Chacune garde son nom|Jedes behält seinen Namen|Cada uma mantém seu nome
One kind at a time|Un tipo cada vez|Un type à la fois|Eins nach dem anderen|Um tipo por vez
Convert the pictures first, then the PDF.|Convierte primero las imágenes y luego el PDF.|Convertissez d'abord les images, puis le PDF.|Wandle zuerst die Bilder um, dann das PDF.|Converta primeiro as imagens, depois o PDF.
Very big pictures came out smaller: this browser can't make them any bigger.|Las imágenes muy grandes han salido más pequeñas: este navegador no puede hacerlas mayores.|Les très grandes images sont sorties plus petites : ce navigateur ne peut pas faire plus grand.|Sehr große Bilder wurden kleiner: Größer kann dieser Browser sie nicht machen.|Imagens muito grandes saíram menores: este navegador não consegue fazê-las maiores.
Credits|Créditos|Crédits|Mitwirkende|Créditos
This browser ran out of room for a picture that big. Try a smaller size.|Este navegador no tiene espacio para una imagen tan grande. Prueba un tamaño menor.|Ce navigateur manque de place pour une image si grande. Essayez une taille plus petite.|Für ein so großes Bild fehlt diesem Browser der Platz. Nimm eine kleinere Größe.|Este navegador não tem espaço para uma imagem tão grande. Tente um tamanho menor.
Compress|Comprimir|Compresser|Verkleinern|Comprimir
A smaller PDF, easier to send|Un PDF más pequeño, fácil de enviar|Un PDF plus léger, facile à envoyer|Ein kleineres PDF, leichter zu senden|Um PDF menor, fácil de enviar
Good quality|Buena calidad|Bonne qualité|Gute Qualität|Boa qualidade
Smallest|Mínimo|Minimum|Minimal|Mínimo
Pictures stay sharp enough to read and print.|Las imágenes siguen nítidas para leer e imprimir.|Les images restent assez nettes pour lire et imprimer.|Bilder bleiben scharf genug zum Lesen und Drucken.|As imagens continuam nítidas para ler e imprimir.
Pictures get softer. Fine on a screen.|Las imágenes pierden nitidez. Bien en pantalla.|Les images sont moins nettes. Bien à l'écran.|Bilder werden weicher. Gut am Bildschirm.|As imagens perdem nitidez. Bom na tela.
Only pictures shrink. Text stays as sharp as it was.|Solo se reducen las imágenes. El texto sigue igual de nítido.|Seules les images sont réduites. Le texte reste aussi net.|Nur Bilder werden kleiner. Der Text bleibt so scharf wie vorher.|Só as imagens diminuem. O texto continua nítido.
Its pictures get smaller, its text stays sharp|Sus imágenes se reducen, el texto sigue nítido|Ses images sont réduites, son texte reste net|Bilder werden kleiner, Text bleibt scharf|As imagens diminuem, o texto continua nítido
{} (compressed)|{} (comprimido)|{} (compressé)|{} (verkleinert)|{} (comprimido)
It was already about as small as it gets.|Ya era casi lo más pequeño posible.|Il était déjà presque au plus léger.|Es war schon fast so klein wie möglich.|Já estava quase no menor tamanho possível.
{}% smaller|{} % más pequeño|{} % plus léger|{} % kleiner|{}% menor
Rotate|Girar|Tourner|Drehen|Girar
Rotate all|Girar todo|Tout tourner|Alle drehen|Girar tudo
All pages rotated|Todas las páginas giradas|Tout est tourné|Alle Seiten gedreht|Todas as páginas giradas
Delete|Borrar|Suppr.|Löschen|Apagar
Undo|Deshacer|Annuler|Zurück|Desfazer
{} edited|{} editado|{} modifié|{} bearbeitet|{} editado
PDF to text|PDF a texto|PDF vers texte|PDF zu Text|PDF para texto
Get the words out of a PDF|Saca las palabras|Sortez les mots|Holt die Wörter heraus|Tire as palavras
Makes a text file with all the words, without the layout or pictures.|Crea un archivo de texto con todas las palabras, sin el diseño ni las imágenes.|Crée un fichier texte avec tous les mots, sans la mise en page ni les images.|Macht eine Textdatei mit allen Wörtern, ohne Layout und Bilder.|Cria um arquivo de texto com todas as palavras, sem o layout nem as imagens.
Its words become a text file|Sus palabras pasan a un archivo de texto|Ses mots deviennent un fichier texte|Seine Wörter werden zur Textdatei|As palavras viram um arquivo de texto
Your text is ready|Tu texto está listo|Votre texte est prêt|Dein Text ist fertig|Seu texto está pronto
Copy the text|Copiar el texto|Copier le texte|Text kopieren|Copiar o texto
Copied|Copiado|Copié|Kopiert|Copiado
1 page has no text in it. It's probably a scan.|1 página no tiene texto. Quizá sea un escaneo.|1 page n'a pas de texte. C'est sans doute un scan.|1 Seite enthält keinen Text. Wohl ein Scan.|1 página não tem texto. Deve ser digitalizada.
{} pages have no text in them. They're probably scans.|{} páginas no tienen texto. Quizá sean escaneos.|{} pages n'ont pas de texte. Ce sont sans doute des scans.|{} Seiten enthalten keinen Text. Wohl Scans.|{} páginas não têm texto. Devem ser digitalizadas.
It has no text in it. It's probably a scan, which is a picture of a page.|No tiene texto. Quizá sea un escaneo, es decir, una imagen de una página.|Il ne contient pas de texte. C'est sans doute un scan, donc une image de page.|Es enthält keinen Text. Wohl ein Scan, also ein Bild einer Seite.|Não tem texto. Deve ser digitalizado, ou seja, uma imagem da página.
Lock a PDF, or unlock it|Protege un PDF o quítale la clave|Protégez un PDF, ou l'inverse|PDF sperren oder entsperren|Proteja um PDF, ou tire a senha
New password|Contraseña nueva|Nouveau mot de passe|Neues Passwort|Nova senha
Remove it|Quitarla|Le retirer|Entfernen|Tirar
Change it|Cambiarla|Le changer|Ändern|Trocar
You'll need it to open the new PDF. Keep it somewhere safe: a lost password can't be recovered.|Hace falta para abrir el PDF nuevo. Guárdala bien: no se puede recuperar.|Il faut ce mot de passe pour ouvrir le nouveau PDF. Gardez-le bien : il est impossible à retrouver.|Damit öffnet man das neue PDF. Bewahre es gut auf: Es lässt sich nicht wiederherstellen.|É preciso para abrir o novo PDF. Guarde bem: não dá para recuperar.
The new PDF opens without a password.|El PDF nuevo se abre sin contraseña.|Le nouveau PDF s'ouvre sans mot de passe.|Das neue PDF öffnet sich ohne Passwort.|O novo PDF abre sem senha.
Add a password, or remove one you know|Pon una contraseña, o quita una que sepas|Ajoutez un mot de passe, ou retirez-en un connu|Passwort setzen oder ein bekanntes entfernen|Ponha uma senha, ou tire uma que você sabe
{} locked|{} protegido|{} protégé|{} gesperrt|{} protegido
{} unlocked|{} sin contraseña|{} sans mot de passe|{} entsperrt|{} sem senha
It asks for the password when it's opened.|Pide la contraseña al abrirlo.|Il demande le mot de passe à l'ouverture.|Beim Öffnen wird das Passwort verlangt.|Pede a senha ao abrir.
It opens without a password now.|Ahora se abre sin contraseña.|Il s'ouvre maintenant sans mot de passe.|Es öffnet sich jetzt ohne Passwort.|Agora abre sem senha.
View/Edit PDF|Ver/editar PDF|Voir/éditer PDF|PDF bearbeiten|Ver/editar PDF
Read, fill in, sign, tidy pages|Leer, rellenar, firmar, ordenar|Lire, remplir, signer, ranger|Lesen, ausfüllen, signieren, ordnen|Ler, preencher, assinar, arrumar
Then read it, fill it in or sign it|Luego léelo, rellénalo o fírmalo|Puis lisez-le, remplissez-le ou signez-le|Dann lesen, ausfüllen oder unterschreiben|Depois leia, preencha ou assine
Add text, highlights, notes, drawings and your signature, fill in forms, and move, turn, insert or delete pages.|Añade texto, resaltados, notas, dibujos y tu firma, rellena formularios y mueve, gira, inserta o borra páginas.|Ajoutez du texte, du surlignage, des notes, des dessins et votre signature, remplissez des formulaires, et déplacez, tournez, insérez ou supprimez des pages.|Text, Markierungen, Notizen, Zeichnungen und deine Unterschrift hinzufügen, Formulare ausfüllen, Seiten verschieben, drehen, einfügen oder löschen.|Adicione texto, realces, notas, desenhos e sua assinatura, preencha formulários e mova, gire, insira ou apague páginas.
Fill and sign|Rellenar y firmar|Remplir et signer|Ausfüllen, signieren|Preencher e assinar
Text|Texto|Texte|Text|Texto
Highlight|Resaltar|Surligner|Markieren|Realçar
Note|Nota|Note|Notiz|Nota
Draw|Dibujar|Dessiner|Zeichnen|Desenhar
Tick|Marca|Coche|Haken|Marca
Numbers|Números|Numéros|Nummern|Números
Insert|Insertar|Insérer|Einfügen|Inserir
Blank|En blanco|Vierge|Leer|Em branco
Fit width|Ajustar ancho|Largeur|Breite|Largura
Find|Buscar|Chercher|Suchen|Buscar
Find the one before|Buscar el anterior|Chercher le précédent|Vorigen Treffer suchen|Buscar o anterior
Find the next one|Buscar el siguiente|Chercher le suivant|Nächsten Treffer suchen|Buscar o próximo
Not found|No está|Introuvable|Nicht gefunden|Não achei
Zoom in|Acercar|Agrandir|Vergrößern|Aumentar
Zoom out|Alejar|Réduire|Verkleinern|Diminuir
Redo|Rehacer|Rétablir|Wiederholen|Refazer
Smaller|Más pequeño|Plus petit|Kleiner|Menor
Bigger|Más grande|Plus grand|Größer|Maior
Thinner|Más fino|Plus fin|Dünner|Mais fino
Thicker|Más grueso|Plus épais|Dicker|Mais grosso
Write your note|Escribe tu nota|Écrivez votre note|Notiz schreiben|Escreva sua nota
Tap where you want to type.|Toca donde quieras escribir.|Touchez là où vous voulez écrire.|Tippe dorthin, wo du schreiben willst.|Toque onde quer escrever.
Click where you want to type.|Haz clic donde quieras escribir.|Cliquez là où vous voulez écrire.|Klick dorthin, wo du schreiben willst.|Clique onde quer escrever.
Drag over the words to highlight.|Arrastra sobre las palabras para resaltarlas.|Glissez sur les mots à surligner.|Zieh über die Wörter, um sie zu markieren.|Arraste sobre as palavras para realçar.
Tap where the note should go.|Toca donde quieras la nota.|Touchez là où la note doit aller.|Tippe dorthin, wo die Notiz hin soll.|Toque onde a nota deve ficar.
Click where the note should go.|Haz clic donde quieras la nota.|Cliquez là où la note doit aller.|Klick dorthin, wo die Notiz hin soll.|Clique onde a nota deve ficar.
Draw with your finger. Hold still at the end to make a shape neat.|Dibuja con el dedo. Al final, mantenlo quieto para perfeccionar la forma.|Dessinez avec le doigt. À la fin, ne bougez plus pour obtenir une forme nette.|Zeichne mit dem Finger. Halte am Ende kurz still, dann wird die Form sauber.|Desenhe com o dedo. No final, pare um instante para a forma ficar perfeita.
Draw with the mouse. Hold still at the end to make a shape neat.|Dibuja con el ratón. Al final, mantenlo quieto para perfeccionar la forma.|Dessinez avec la souris. À la fin, ne bougez plus pour obtenir une forme nette.|Zeichne mit der Maus. Halte am Ende kurz still, dann wird die Form sauber.|Desenhe com o mouse. No final, pare um instante para a forma ficar perfeita.
Tap where the tick should go.|Toca donde quieras la marca.|Touchez là où la coche doit aller.|Tippe dorthin, wo der Haken hin soll.|Toque onde a marca deve ficar.
Click where the tick should go.|Haz clic donde quieras la marca.|Cliquez là où la coche doit aller.|Klick dorthin, wo der Haken hin soll.|Clique onde a marca deve ficar.
Drag it into place. Pull its corner to resize it.|Arrástralo a su sitio. Con la esquina cambias el tamaño.|Glissez-le à sa place. Son coin change la taille.|Zieh es an seinen Platz. Die Ecke ändert die Größe.|Arraste para o lugar. O canto muda o tamanho.
Edits the words in PDFs|Edita el texto de los PDF|Modifie le texte des PDF|Ändert den Text in PDFs|Edita o texto dos PDFs
Black|Negro|Noir|Schwarz|Preto
Blue|Azul|Bleu|Blau|Azul
Red|Rojo|Rouge|Rot|Vermelho
Yellow|Amarillo|Jaune|Gelb|Amarelo
Green|Verde|Vert|Grün|Verde
Pink|Rosa|Rose|Rosa|Rosa
Draw it|Dibujarla|La dessiner|Zeichnen|Desenhar
Use a picture|Usar una imagen|Utiliser une image|Bild verwenden|Usar uma imagem
Choose a picture|Elegir una imagen|Choisir une image|Bild wählen|Escolher uma imagem
Dark ink on white paper works best.|Mejor con tinta oscura en papel blanco.|L'idéal : encre foncée sur papier blanc.|Am besten dunkle Tinte auf weißem Papier.|O melhor é tinta escura em papel branco.
No signature found in that picture. Dark ink on white paper works best.|No se ve ninguna firma en esa imagen. Mejor con tinta oscura en papel blanco.|Aucune signature trouvée sur cette image. L'idéal : encre foncée sur papier blanc.|Auf dem Bild ist keine Unterschrift zu finden. Am besten dunkle Tinte auf weißem Papier.|Nenhuma assinatura encontrada na imagem. O melhor é tinta escura em papel branco.
Make a new one|Hacer otra|En faire une autre|Neu machen|Fazer outra
Close|Cerrar|Fermer|Schließen|Fechar
Sign|Firmar|Signer|Signatur|Assinar
Video & GIF|Vídeo y GIF|Vidéo et GIF|Video & GIF|Vídeo e GIF
To a GIF, or just the sound|A GIF, o solo el sonido|En GIF, ou juste le son|Zu GIF, oder nur der Ton|Para GIF, ou só o som
Settings|Ajustes|Réglages|Einstellungen|Ajustes
Back|Atrás|Retour|Zurück|Voltar
Export|Exportar|Exporter|Exportieren|Exportar
File name|Nombre del archivo|Nom du fichier|Dateiname|Nome do arquivo
Choose a folder|Elegir una carpeta|Choisir un dossier|Ordner wählen|Escolher uma pasta
Nothing to use in that folder|No hay nada útil en esa carpeta|Rien à utiliser dans ce dossier|In dem Ordner ist nichts Passendes|Nada para usar nessa pasta
It has no files this tool can open.|No tiene archivos que esta herramienta pueda abrir.|Il ne contient aucun fichier que cet outil peut ouvrir.|Er enthält keine Dateien, die dieses Werkzeug öffnen kann.|Ela não tem arquivos que esta ferramenta possa abrir.
One file at a time|Un archivo cada vez|Un fichier à la fois|Eine Datei nach der anderen|Um arquivo por vez
That folder has {} files that fit. Choose the one you want.|Esa carpeta tiene {} archivos que sirven. Elige el que quieras.|Ce dossier contient {} fichiers possibles. Choisissez celui que vous voulez.|In dem Ordner passen {} Dateien. Wähle die gewünschte aus.|Essa pasta tem {} arquivos que servem. Escolha o que você quer.
Choose photos|Elegir fotos|Choisir des photos|Fotos wählen|Escolher fotos
JPG, PNG, HEIC and more|JPG, PNG, HEIC y más|JPG, PNG, HEIC et plus|JPG, PNG, HEIC und mehr|JPG, PNG, HEIC e mais
Choose PDFs|Elegir PDF|Choisir des PDF|PDFs wählen|Escolher PDFs
Two or more|Dos o más|Deux ou plus|Zwei oder mehr|Dois ou mais
Choose a PDF|Elegir un PDF|Choisir un PDF|PDF wählen|Escolher um PDF
Then tap the pages you want|Luego toca las páginas que quieras|Puis touchez les pages voulues|Dann auf die gewünschten Seiten tippen|Depois toque nas páginas que quer
Choose a video or GIF|Elegir un vídeo o GIF|Choisir une vidéo ou un GIF|Video oder GIF wählen|Escolher um vídeo ou GIF
A video becomes a GIF or a sound, a GIF an MP4|Un vídeo pasa a GIF o sonido, un GIF a MP4|Une vidéo devient un GIF ou un son, un GIF un MP4|Ein Video wird ein GIF oder Ton, ein GIF ein MP4|Um vídeo vira GIF ou som, um GIF vira MP4
Make|Crear|Créer|Erstellen|Criar
Sound|Sonido|Son|Ton|Som
Format|Formato|Format|Format|Formato
This video has no sound.|Este vídeo no tiene sonido.|Cette vidéo n'a pas de son.|Dieses Video hat keinen Ton.|Este vídeo não tem som.
The sound just as it is in the video. Small, and plays on nearly anything.|El sonido tal como está en el vídeo. Pequeño, y se oye en casi todo.|Le son tel qu'il est dans la vidéo. Léger, et lu presque partout.|Der Ton genau wie im Video. Klein, und läuft fast überall.|O som tal como está no vídeo. Pequeno, e toca em quase tudo.
Full-quality sound, but big files.|Sonido en calidad completa, pero archivos grandes.|Son en pleine qualité, mais fichiers lourds.|Ton in voller Qualität, aber große Dateien.|Som com qualidade total, mas arquivos grandes.
Your sound is ready|Tu sonido está listo|Votre son est prêt|Dein Ton ist fertig|Seu som está pronto
There's no sound in this video, or this browser can't read it.|Este vídeo no tiene sonido, o este navegador no puede leerlo.|Cette vidéo n'a pas de son, ou ce navigateur ne peut pas le lire.|Dieses Video hat keinen Ton, oder dieser Browser kann ihn nicht lesen.|Este vídeo não tem som, ou este navegador não consegue lê-lo.
That's too long for a WAV here. Pick M4A, or use the Windows app.|Es demasiado largo para un WAV aquí. Elige M4A o usa la app de Windows.|C'est trop long pour un WAV ici. Choisissez M4A, ou l'app Windows.|Das ist hier zu lang für eine WAV. Wähle M4A oder die Windows-App.|É longo demais para um WAV aqui. Escolha M4A ou use o app do Windows.
From Files or iCloud|Desde Archivos o iCloud|Depuis Fichiers ou iCloud|Aus Dateien oder iCloud|De Arquivos ou iCloud
From your files|Desde tus archivos|Depuis vos fichiers|Aus deinen Dateien|Dos seus arquivos
From Photos or Files|Desde Fotos o Archivos|Depuis Photos ou Fichiers|Aus Fotos oder Dateien|De Fotos ou Arquivos
Photos|Fotos|Photos|Fotos|Fotos
PDFs|PDF|PDF|PDFs|PDFs
Add|Añadir|Ajouter|Hinzufügen|Adicionar
Change|Cambiar|Changer|Ändern|Trocar
Remove {}|Quitar {}|Retirer {}|{} entfernen|Remover {}
{} page|{} página|{} page|{} Seite|{} página
{} pages|{} páginas|{} pages|{} Seiten|{} páginas
{} PDF|{} PDF|{} PDF|{} PDF|{} PDF
{} PDFs|{} PDF|{} PDF|{} PDFs|{} PDFs
{} picture|{} imagen|{} image|{} Bild|{} imagem
{} pictures|{} imágenes|{} images|{} Bilder|{} imagens
Page size|Tamaño de página|Format de page|Seitengröße|Tamanho da página
Auto|Auto|Auto|Auto|Auto
More|Más|Plus|Mehr|Mais
Auto makes each page exactly the size of its photo.|Auto da a cada página el tamaño de su foto.|Auto donne à chaque page la taille de sa photo.|Auto macht jede Seite so groß wie ihr Foto.|Auto deixa cada página do tamanho da foto.
Photo 4×6|Foto 4×6|Photo 4×6|Foto 4×6|Foto 4×6
Photo 5×7|Foto 5×7|Photo 5×7|Foto 5×7|Foto 5×7
Photo 8×10|Foto 8×10|Photo 8×10|Foto 8×10|Foto 8×10
Letter|Carta|Letter|Letter|Carta
Drag a photo by its dots to change the order.|Arrastra una foto por los puntos para cambiar el orden.|Glissez une photo par ses points pour changer l'ordre.|Ziehe ein Foto an den Punkten, um die Reihenfolge zu ändern.|Arraste uma foto pelos pontos para mudar a ordem.
Add at least one more PDF to join them.|Añade al menos otro PDF para unirlos.|Ajoutez au moins un autre PDF pour les réunir.|Füge mindestens ein weiteres PDF hinzu.|Adicione pelo menos mais um PDF para juntar.
They're joined from top to bottom. Drag one by its dots to move it.|Se unen de arriba abajo. Arrastra uno por los puntos para moverlo.|Ils sont réunis de haut en bas. Glissez-en un par ses points pour le déplacer.|Sie werden von oben nach unten verbunden. Ziehe eins an den Punkten, um es zu verschieben.|São juntados de cima para baixo. Arraste um pelos pontos para mover.
Combined|Combinado|Fusion|Zusammen|Combinado
Pages|Páginas|Pages|Seiten|Páginas
Page {}|Página {}|Page {}|Seite {}|Página {}
{} of {} picked|{} de {} elegidas|{} sur {} choisies|{} von {} gewählt|{} de {} escolhidas
{} of {}|{} de {}|{} sur {}|{} von {}|{} de {}
All|Todas|Toutes|Alle|Todas
None|Ninguna|Aucune|Keine|Nenhuma
Take pages out|Sacar páginas|Sortir des pages|Seiten nehmen|Tirar páginas
One PDF per page|Un PDF por página|Un PDF par page|Ein PDF pro Seite|Um PDF por página
Tap the pages you want. They go into a new PDF.|Toca las páginas que quieras. Van a un PDF nuevo.|Touchez les pages voulues. Elles vont dans un nouveau PDF.|Tippe auf die gewünschten Seiten. Sie kommen in ein neues PDF.|Toque nas páginas que quer. Elas vão para um novo PDF.
Every page becomes a PDF of its own.|Cada página pasa a ser un PDF.|Chaque page devient un PDF.|Jede Seite wird ein eigenes PDF.|Cada página vira um PDF.
{}, page {}|{}, página {}|{}, page {}|{}, Seite {}|{}, página {}
{}, pages {}|{}, páginas {}|{}, pages {}|{}, Seiten {}|{}, páginas {}
Type|Tipo|Type|Typ|Tipo
Quality|Calidad|Qualité|Qualität|Qualidade
Small files, fine on a screen.|Archivos pequeños, bien en pantalla.|Fichiers légers, bien à l'écran.|Kleine Dateien, gut am Bildschirm.|Arquivos pequenos, bons na tela.
Sharp, and good for printing.|Nítido y bueno para imprimir.|Net, et bien pour imprimer.|Scharf und gut zum Drucken.|Nítido e bom para imprimir.
Very sharp, but big and slow.|Muy nítido, pero grande y lento.|Très net, mais lourd et lent.|Sehr scharf, aber groß und langsam.|Muito nítido, mas grande e lento.
Previous page|Página anterior|Page précédente|Vorherige Seite|Página anterior
Next page|Página siguiente|Page suivante|Nächste Seite|Próxima página
Draw your signature here|Dibuja tu firma aquí|Dessinez votre signature ici|Hier unterschreiben|Desenhe sua assinatura aqui
Your signature|Tu firma|Votre signature|Deine Unterschrift|Sua assinatura
Black ink|Tinta negra|Encre noire|Schwarze Tinte|Tinta preta
Blue ink|Tinta azul|Encre bleue|Blaue Tinte|Tinta azul
Clear|Vaciar|Vider|Leeren|Limpar
Cancel|Cancelar|Annuler|Abbrechen|Cancelar
Use it|Usar|Utiliser|Verwenden|Usar
Remember it on this phone|Recordarla en este teléfono|La garder sur ce téléphone|Auf diesem Handy merken|Lembrar neste celular
Remember it on this computer|Recordarla en este ordenador|La garder sur cet ordinateur|Auf diesem Computer merken|Lembrar neste computador
Forget it on this phone|Olvidarla en este teléfono|L'oublier sur ce téléphone|Auf diesem Handy löschen|Esquecer neste celular
Forget it on this computer|Olvidarla en este ordenador|L'oublier sur cet ordinateur|Auf diesem Computer löschen|Esquecer neste computador
Part to use|Parte a usar|Partie à utiliser|Ausschnitt|Parte a usar
Whole|Todo|Tout|Ganz|Tudo
Play|Reproducir|Lire|Abspielen|Reproduzir
Pause|Pausar|Pause|Anhalten|Pausar
Length|Duración|Durée|Länge|Duração
Size|Tamaño|Taille|Größe|Tamanho
Small|Pequeño|Petit|Klein|Pequeno
Medium|Mediano|Moyen|Mittel|Médio
Large|Grande|Grand|Groß|Grande
No sound: a GIF is only pictures.|Sin sonido: un GIF solo tiene imágenes.|Sans son : un GIF n'a que des images.|Ohne Ton: Ein GIF hat nur Bilder.|Sem som: um GIF só tem imagens.
Long or large GIFs get big and take a while.|Los GIF largos o grandes pesan mucho y tardan.|Les GIF longs ou grands sont lourds et lents à créer.|Lange oder große GIFs brauchen Platz und Zeit.|GIFs longos ou grandes pesam mais e demoram.
Makes an MP4 video, which more apps accept than a GIF.|Crea un vídeo MP4, que aceptan más apps que un GIF.|Crée une vidéo MP4, acceptée par plus d'applis qu'un GIF.|Erstellt ein MP4-Video, das mehr Apps annehmen als ein GIF.|Cria um vídeo MP4, aceito por mais apps que um GIF.
Makes an MP4 video, which more apps accept than a GIF. It's repeated to last at least 3 seconds.|Crea un vídeo MP4, que aceptan más apps que un GIF. Se repite hasta durar al menos 3 segundos.|Crée une vidéo MP4, acceptée par plus d'applis qu'un GIF. Elle se répète pour durer au moins 3 secondes.|Erstellt ein MP4-Video, das mehr Apps annehmen als ein GIF. Es wird wiederholt, bis es mindestens 3 Sekunden dauert.|Cria um vídeo MP4, aceito por mais apps que um GIF. Ele se repete até durar pelo menos 3 segundos.
Your PDF is ready|Tu PDF está listo|Votre PDF est prêt|Dein PDF ist fertig|Seu PDF está pronto
Your PDFs are ready|Tus PDF están listos|Vos PDF sont prêts|Deine PDFs sind fertig|Seus PDFs estão prontos
Your picture is ready|Tu imagen está lista|Votre image est prête|Dein Bild ist fertig|Sua imagem está pronta
Your pictures are ready|Tus imágenes están listas|Vos images sont prêtes|Deine Bilder sind fertig|Suas imagens estão prontas
Your GIF is ready|Tu GIF está listo|Votre GIF est prêt|Dein GIF ist fertig|Seu GIF está pronto
Your video is ready|Tu vídeo está listo|Votre vidéo est prête|Dein Video ist fertig|Seu vídeo está pronto
The new PDF has no password.|El PDF nuevo no tiene contraseña.|Le nouveau PDF n'a pas de mot de passe.|Das neue PDF hat kein Passwort.|O novo PDF não tem senha.
It opens with the same password as before.|Se abre con la misma contraseña que antes.|Il s'ouvre avec le même mot de passe qu'avant.|Es öffnet sich mit demselben Passwort wie vorher.|Abre com a mesma senha de antes.
They open with the same password as before.|Se abren con la misma contraseña que antes.|Ils s'ouvrent avec le même mot de passe qu'avant.|Sie öffnen sich mit demselben Passwort wie vorher.|Abrem com a mesma senha de antes.
Save|Guardar|Enregistrer|Speichern|Salvar
Save or share|Guardar o compartir|Enregistrer ou partager|Speichern oder teilen|Salvar ou compartilhar
Save as a ZIP|Guardar como ZIP|Enregistrer en ZIP|Als ZIP speichern|Salvar como ZIP
Share|Compartir|Partager|Teilen|Compartilhar
Open|Abrir|Ouvrir|Öffnen|Abrir
Copy|Copiar|Copier|Kopieren|Copiar
Edit|Editar|Modifier|Bearbeiten|Editar
Keep editing|Seguir editando|Continuer|Weiter bearbeiten|Continuar editando
Crop|Recortar|Rogner|Zuschneiden|Recortar
Reset|Restablecer|Rétablir|Zurücksetzen|Redefinir
Free|Libre|Libre|Frei|Livre
Square|Cuadrado|Carré|Quadrat|Quadrado
Done|Listo|Terminé|Fertig|Pronto
Exact|Exacto|Exacte|Genau|Exato
Width|Ancho|Largeur|Breite|Largura
Height|Alto|Hauteur|Höhe|Altura
Any size|Cualquiera|Libre|Egal|Qualquer
Other|Otro|Autre|Andere|Outro
Leave one empty to keep the photo's shape.|Deja uno vacío para conservar la forma de la foto.|Laissez-en un vide pour garder la forme de la photo.|Lass ein Feld leer, um die Form des Fotos zu behalten.|Deixe um vazio para manter o formato da foto.
The middle is kept. Tap Crop to keep another part.|Se conserva el centro. Toca Recortar para elegir otra parte.|Le milieu est gardé. Touchez Rogner pour garder une autre partie.|Die Mitte bleibt. Tippe auf Zuschneiden, um einen anderen Teil zu behalten.|O meio é mantido. Toque em Recortar para manter outra parte.
That's bigger than the photo, so it may look soft.|Es más grande que la foto, así que puede verse borrosa.|C'est plus grand que la photo : elle peut paraître floue.|Das ist größer als das Foto, es kann unscharf aussehen.|É maior que a foto, então pode ficar sem nitidez.
A JPG stays sharper under a size.|Con un límite, un JPG se ve más nítido.|Avec une limite, un JPG reste plus net.|Mit einem Limit bleibt ein JPG schärfer.|Com um limite, um JPG fica mais nítido.
It can't get under {} at this size. This is as small as it goes.|No puede bajar de {} con estas medidas. Es lo más pequeño posible.|Impossible de passer sous {} à cette taille. C'est le minimum possible.|In dieser Größe geht es nicht unter {}. Kleiner wird es nicht.|Não dá para ficar abaixo de {} neste tamanho. É o menor possível.
It can't get under {}. This is as small as it goes.|No puede bajar de {}. Es lo más pequeño posible.|Impossible de passer sous {}. C'est le minimum possible.|Es geht nicht unter {}. Kleiner wird es nicht.|Não dá para ficar abaixo de {}. É o menor possível.
{} of them can't get under {}. They're as small as they go.|{} no pueden bajar de {}. Son lo más pequeñas posible.|{} ne peuvent pas passer sous {}. C'est le minimum possible.|{} davon gehen nicht unter {}. Kleiner werden sie nicht.|{} não ficam abaixo de {}. São as menores possíveis.
Copying…|Copiando…|Copie en cours…|Wird kopiert…|Copiando…
Pasting…|Pegando…|Collage en cours…|Wird eingefügt…|Colando…
Nothing was pasted. You can also choose the photo above.|No se pegó nada. También puedes elegir la foto arriba.|Rien n'a été collé. Vous pouvez aussi choisir la photo ci-dessus.|Es wurde nichts eingefügt. Du kannst das Foto auch oben auswählen.|Nada foi colado. Você também pode escolher a foto acima.
That photo can't be pasted|Esa foto no se puede pegar|Cette photo ne peut pas être collée|Dieses Foto lässt sich nicht einfügen|Não dá para colar essa foto
Your phone didn't hand it over. Choose it from your photos instead.|Tu teléfono no la entregó. Elígela entre tus fotos.|Votre téléphone ne l'a pas transmise. Choisissez-la dans vos photos.|Dein Handy hat es nicht herausgegeben. Wähle es stattdessen aus deinen Fotos.|Seu celular não a entregou. Escolha-a nas suas fotos.
That's a link, not a photo|Eso es un enlace, no una foto|C'est un lien, pas une photo|Das ist ein Link, kein Foto|Isso é um link, não uma foto
Open the photo, touch and hold it, tap Copy, then paste it here.|Abre la foto, mantenla pulsada, toca Copiar y pégala aquí.|Ouvrez la photo, maintenez le doigt dessus, touchez Copier, puis collez-la ici.|Öffne das Foto, halte es gedrückt, tippe auf Kopieren und füge es hier ein.|Abra a foto, mantenha o dedo nela, toque em Copiar e cole aqui.
Paste a photo|Pegar una foto|Coller une photo|Foto einfügen|Colar uma foto
No photo to paste|No hay ninguna foto que pegar|Aucune photo à coller|Kein Foto zum Einfügen|Nenhuma foto para colar
Copy a photo first, then tap Paste a photo.|Copia primero una foto y luego toca Pegar una foto.|Copiez d'abord une photo, puis touchez Coller une photo.|Kopiere erst ein Foto und tippe dann auf Foto einfügen.|Copie uma foto primeiro e toque em Colar uma foto.
Your phone didn't allow it|Tu teléfono no lo permitió|Votre téléphone ne l'a pas permis|Dein Handy hat es nicht erlaubt|Seu celular não permitiu
Allow pasting for this page in the browser, then try again.|Permite pegar en esta página desde el navegador e inténtalo de nuevo.|Autorisez le collage pour cette page dans le navigateur, puis réessayez.|Erlaube das Einfügen für diese Seite im Browser und versuch es noch einmal.|Permita colar nesta página no navegador e tente de novo.
Make another|Hacer otro|Recommencer|Noch eins machen|Fazer outro
Look|Aspecto|Apparence|Aussehen|Aparência
Language|Idioma|Langue|Sprache|Idioma
System default|Según el sistema|Comme le système|Wie das System|Padrão do sistema
Quick Convert|Conversión rápida|Conversion rapide|Schnell umwandeln|Conversão rápida
Add any file and pick what it becomes.|Añade un archivo y elige en qué se convierte.|Ajoutez un fichier et choisissez ce qu'il devient.|Datei hinzufügen und wählen, was daraus wird.|Adicione um arquivo e escolha no que ele vira.
Choose any file|Elegir un archivo|Choisir un fichier|Datei wählen|Escolher um arquivo
A photo, PDF, video or GIF|Una foto, un PDF, un vídeo o un GIF|Une photo, un PDF, une vidéo ou un GIF|Ein Foto, PDF, Video oder GIF|Uma foto, um PDF, um vídeo ou um GIF
Drop any file here|Suelta aquí un archivo|Déposez un fichier ici|Datei hier ablegen|Solte um arquivo aqui
Add a file to see what it can become.|Añade un archivo para ver en qué puede convertirse.|Ajoutez un fichier pour voir ce qu'il peut devenir.|Füge eine Datei hinzu, um zu sehen, was daraus werden kann.|Adicione um arquivo para ver no que ele pode virar.
Smaller PDF|PDF más pequeño|PDF plus léger|Kleineres PDF|PDF menor
No password|Sin contraseña|Sans mot de passe|Ohne Passwort|Sem senha
One PDF|Un solo PDF|Un seul PDF|Ein PDF|Um só PDF
Replace|Reemplazar|Remplacer|Ersetzen|Substituir
The other files were left out. Convert them on their own.|Los demás archivos se omitieron. Conviértelos por separado.|Les autres fichiers ont été laissés de côté. Convertissez-les à part.|Die anderen Dateien wurden ausgelassen. Wandle sie einzeln um.|Os outros arquivos ficaram de fora. Converta-os separadamente.
This page can't open Word, Excel or PowerPoint files. The free Windows app can.|Esta página no abre archivos de Word, Excel ni PowerPoint. La app gratuita de Windows sí.|Cette page n'ouvre pas les fichiers Word, Excel ou PowerPoint. L'appli Windows gratuite, si.|Diese Seite öffnet keine Word-, Excel- oder PowerPoint-Dateien. Die kostenlose Windows-App schon.|Esta página não abre arquivos do Word, Excel ou PowerPoint. O app gratuito do Windows abre.
This page can't convert sounds. The free Windows app can.|Esta página no convierte sonidos. La app gratuita de Windows sí.|Cette page ne convertit pas les sons. L'appli Windows gratuite, si.|Diese Seite wandelt keine Töne um. Die kostenlose Windows-App schon.|Esta página não converte sons. O app gratuito do Windows converte.
This page opens photos, PDFs, videos and GIFs.|Esta página abre fotos, PDF, vídeos y GIF.|Cette page ouvre les photos, PDF, vidéos et GIF.|Diese Seite öffnet Fotos, PDFs, Videos und GIFs.|Esta página abre fotos, PDFs, vídeos e GIFs.
Replace these files?|¿Reemplazar estos archivos?|Remplacer ces fichiers ?|Diese Dateien ersetzen?|Substituir estes arquivos?
Different kinds of files can't be converted together.|Los archivos de distinto tipo no se pueden convertir juntos.|Des fichiers de types différents ne peuvent pas être convertis ensemble.|Verschiedene Dateiarten lassen sich nicht zusammen umwandeln.|Arquivos de tipos diferentes não podem ser convertidos juntos.
Make a new ZIP?|¿Crear un ZIP nuevo?|Créer un nouveau ZIP ?|Neue ZIP erstellen?|Criar um novo ZIP?
{} is closed, and these files go into a new ZIP.|{} se cierra y estos archivos van en un ZIP nuevo.|{} est fermé, et ces fichiers vont dans un nouveau ZIP.|{} wird geschlossen, und diese Dateien kommen in eine neue ZIP.|{} é fechado, e estes arquivos vão para um novo ZIP.
New ZIP|ZIP nuevo|Nouveau ZIP|Neue ZIP|Novo ZIP
Save your changes?|¿Guardar los cambios?|Enregistrer les changements ?|Änderungen speichern?|Salvar as mudanças?
Don't save|No guardar|Ne pas enregistrer|Nicht speichern|Não salvar
To {}. If you don't, your edits are lost.|En {}. Si no, se pierden.|Dans {}. Sinon, ils sont perdus.|In {}. Sonst gehen sie verloren.|Em {}. Senão, elas se perdem.
Different file|Otro archivo|Autre fichier|Andere Datei|Outro arquivo
Opens on anything|Se abre en todas partes|S'ouvre partout|Lässt sich überall öffnen|Abre em qualquer lugar
Sharpest, but a bigger file|La más nítida, pero pesa más|Le plus net, mais plus lourd|Am schärfsten, aber größer|A mais nítida, mas pesa mais
Small, for websites|Pequeña, para sitios web|Léger, pour les sites web|Klein, für Webseiten|Pequena, para sites
Smallest, best on Apple devices|La más pequeña, ideal en Apple|Le plus léger, idéal sur Apple|Am kleinsten, ideal für Apple|A menor, ideal na Apple
Good for printing and sending|Bueno para imprimir y enviar|Bien pour imprimer et envoyer|Gut zum Drucken und Senden|Bom para imprimir e enviar
Suggested because it's a big file.|Sugerido porque es un archivo grande.|Suggéré car le fichier est lourd.|Vorgeschlagen, weil die Datei groß ist.|Sugerido porque o arquivo é grande.
Suggested because it's a long document.|Sugerido porque es un documento largo.|Suggéré car le document est long.|Vorgeschlagen, weil das Dokument lang ist.|Sugerido porque o documento é longo.
Suggested because it's a long scan.|Sugerido porque es un escaneo largo.|Suggéré car c'est un long scan.|Vorgeschlagen, weil es ein langer Scan ist.|Sugerido porque é uma digitalização longa.
Zip & unzip|Comprimir ZIP|Zipper et dézipper|Zip und Entpacken|Zipar e abrir
Open or make a ZIP|Abre o crea un ZIP|Ouvrez ou créez un ZIP|ZIP öffnen oder erstellen|Abra ou crie um ZIP
A ZIP, RAR or 7Z to open, or any files to zip|Un ZIP, RAR o 7Z para abrir, o archivos para comprimir|Un ZIP, RAR ou 7Z à ouvrir, ou des fichiers à zipper|Ein ZIP, RAR oder 7Z zum Öffnen oder Dateien zum Zippen|Um ZIP, RAR ou 7Z para abrir, ou arquivos para zipar
Choose files|Elegir archivos|Choisir des fichiers|Dateien wählen|Escolher arquivos
Files|Archivos|Fichiers|Dateien|Arquivos
Drop files or folders here|Suelta aquí archivos o carpetas|Déposez des fichiers ou dossiers ici|Dateien oder Ordner hier ablegen|Solte arquivos ou pastas aqui
Tap a file to leave it out. The rest come out just as they were packed.|Toca un archivo para dejarlo fuera. Los demás salen tal como estaban.|Touchez un fichier pour l'écarter. Les autres sortent tels quels.|Tippe auf eine Datei, um sie wegzulassen. Der Rest kommt unverändert heraus.|Toque em um arquivo para deixá-lo de fora. Os outros saem como estavam.
Click a file to leave it out. The rest come out just as they were packed.|Haz clic en un archivo para dejarlo fuera. Los demás salen tal como estaban.|Cliquez sur un fichier pour l'écarter. Les autres sortent tels quels.|Klicke auf eine Datei, um sie wegzulassen. Der Rest kommt unverändert heraus.|Clique em um arquivo para deixá-lo de fora. Os outros saem como estavam.
The files go into one ZIP, which every phone and computer can open.|Los archivos van en un solo ZIP, que se abre en cualquier teléfono u ordenador.|Les fichiers vont dans un seul ZIP, lisible sur tout téléphone ou ordinateur.|Die Dateien kommen in ein ZIP, das jedes Handy und jeder Computer öffnet.|Os arquivos vão para um só ZIP, que abre em qualquer celular ou computador.
This file has a password|Este archivo tiene contraseña|Ce fichier a un mot de passe|Diese Datei hat ein Passwort|Este arquivo tem senha
Your ZIP is ready|Tu ZIP está listo|Votre ZIP est prêt|Dein ZIP ist fertig|Seu ZIP está pronto
Your files are ready|Tus archivos están listos|Vos fichiers sont prêts|Deine Dateien sind fertig|Seus arquivos estão prontos
Your file is ready|Tu archivo está listo|Votre fichier est prêt|Deine Datei ist fertig|Seu arquivo está pronto
Save to a folder|Guardar en una carpeta|Enregistrer dans un dossier|In einem Ordner speichern|Salvar em uma pasta
Save all|Guardar todo|Tout enregistrer|Alle speichern|Salvar tudo
Saved|Guardado|Enregistré|Gespeichert|Salvo
1 file|1 archivo|1 fichier|1 Datei|1 arquivo
{} files|{} archivos|{} fichiers|{} Dateien|{} arquivos
1 file left out|1 archivo omitido|1 fichier écarté|1 Datei ausgelassen|1 arquivo ignorado
1 file was damaged and left out.|1 archivo estaba dañado y se omitió.|1 fichier était abîmé et a été écarté.|1 Datei war beschädigt und wurde ausgelassen.|1 arquivo estava danificado e ficou de fora.
{} files were damaged and left out.|{} archivos estaban dañados y se omitieron.|{} fichiers étaient abîmés et ont été écartés.|{} Dateien waren beschädigt und wurden ausgelassen.|{} arquivos estavam danificados e ficaram de fora.
It may be damaged, or only part of it.|Puede estar dañado o incompleto.|Il est peut-être abîmé ou incomplet.|Vielleicht ist sie beschädigt oder nur ein Teil davon.|Pode estar danificado ou incompleto.
There are no files in it.|No contiene archivos.|Il ne contient aucun fichier.|Es sind keine Dateien darin.|Não há arquivos nele.
It has a password. This page can only open locked ZIPs, not a locked RAR or 7Z.|Tiene contraseña. Esta página solo abre ZIP con contraseña, no RAR ni 7Z.|Il a un mot de passe. Cette page n'ouvre que les ZIP protégés, pas les RAR ni les 7Z.|Sie hat ein Passwort. Diese Seite öffnet nur geschützte ZIPs, keine geschützten RAR oder 7Z.|Ele tem senha. Esta página só abre ZIP com senha, não RAR nem 7Z.
The part that opens these files didn't load. Check the connection and try again.|No se cargó la parte que abre estos archivos. Revisa la conexión y prueba otra vez.|La partie qui ouvre ces fichiers n'a pas chargé. Vérifiez la connexion et réessayez.|Der Teil, der diese Dateien öffnet, wurde nicht geladen. Prüfe die Verbindung und versuche es noch einmal.|A parte que abre estes arquivos não carregou. Verifique a conexão e tente de novo.
It's too big for this browser to open. Try a program on your computer.|Es demasiado grande para este navegador. Prueba con un programa en tu ordenador.|Il est trop gros pour ce navigateur. Essayez un logiciel sur votre ordinateur.|Sie ist zu groß für diesen Browser. Versuche es mit einem Programm am Computer.|É grande demais para este navegador. Tente um programa no computador.
A file couldn't be read. Try adding it again.|No se pudo leer un archivo. Prueba a añadirlo otra vez.|Un fichier n'a pas pu être lu. Essayez de l'ajouter à nouveau.|Eine Datei konnte nicht gelesen werden. Füge sie noch einmal hinzu.|Um arquivo não pôde ser lido. Tente adicioná-lo de novo.
That's too much for one ZIP here. Try it in two parts.|Es demasiado para un solo ZIP aquí. Prueba en dos partes.|C'est trop pour un seul ZIP ici. Essayez en deux parties.|Das ist hier zu viel für ein ZIP. Versuche es in zwei Teilen.|É demais para um só ZIP aqui. Tente em duas partes.
The browser wouldn't save them. Try Save as a ZIP.|El navegador no los quiso guardar. Prueba Guardar como ZIP.|Le navigateur a refusé de les enregistrer. Essayez Enregistrer en ZIP.|Der Browser wollte sie nicht speichern. Versuche es als ZIP.|O navegador não quis salvá-los. Tente salvar como ZIP.
The folder couldn't be written to. Try another one.|No se pudo escribir en la carpeta. Prueba con otra.|Impossible d'écrire dans ce dossier. Essayez-en un autre.|In den Ordner konnte nicht geschrieben werden. Versuche einen anderen.|Não foi possível gravar na pasta. Tente outra.
Zips have a tool of their own: Zip & unzip.|Los ZIP tienen su propia herramienta: Comprimir ZIP.|Les ZIP ont leur propre outil : Zipper et dézipper.|Für ZIPs gibt es ein eigenes Werkzeug: Zip und Entpacken.|Os ZIP têm uma ferramenta própria: Zipar e abrir.
Pasted picture|Imagen pegada|Image collée|Eingefügtes Bild|Imagem colada
The shared files didn't arrive. Open them here instead.|Los archivos compartidos no llegaron. Ábrelos aquí.|Les fichiers partagés ne sont pas arrivés. Ouvrez-les ici.|Die geteilten Dateien sind nicht angekommen. Öffne sie hier.|Os arquivos compartilhados não chegaram. Abra-os aqui.
Under a size|Con límite|Limite|Limit|Com limite
No bigger than|No más de|Pas plus de|Nicht größer als|No máximo
Pictures shrink only as much as it takes to fit.|Las imágenes se reducen solo lo necesario.|Les images sont réduites juste ce qu'il faut.|Bilder werden nur so weit verkleinert wie nötig.|As imagens diminuem só o necessário.
It's under {} MB already.|Ya ocupa menos de {} MB.|Il fait déjà moins de {} Mo.|Sie hat schon weniger als {} MB.|Já tem menos de {} MB.
It was under {} MB already, so it's just as it was.|Ya ocupaba menos de {} MB, así que queda igual.|Il faisait déjà moins de {} Mo : il est resté tel quel.|Es hatte schon weniger als {} MB und ist unverändert.|Já tinha menos de {} MB, então ficou igual.
It can't get under {} MB and still be readable. This is as small as it goes.|No puede bajar de {} MB y seguir siendo legible. Es lo más pequeño posible.|Impossible de passer sous {} Mo en restant lisible. C'est le minimum.|Unter {} MB wäre es nicht mehr lesbar. Kleiner geht es nicht.|Não dá para ficar abaixo de {} MB e continuar legível. É o menor possível.
It's under {} MB now.|Ahora ocupa menos de {} MB.|Il fait maintenant moins de {} Mo.|Es hat jetzt weniger als {} MB.|Agora tem menos de {} MB.
See all the tools|Ver todas las herramientas|Voir tous les outils|Alle Werkzeuge ansehen|Ver todas as ferramentas
Resize a photo|Cambiar el tamaño de una foto|Redimensionner une photo|Fotogröße ändern|Redimensionar uma foto
Compress a photo|Comprimir una foto|Compresser une photo|Foto verkleinern|Comprimir uma foto
Make a photo an exact size in pixels, like 600 × 600 for a form or a profile.|Da a una foto un tamaño exacto en píxeles, como 600 × 600 para un formulario o un perfil.|Donnez à une photo une taille exacte en pixels, comme 600 × 600 pour un formulaire ou un profil.|Bring ein Foto auf eine genaue Größe in Pixeln, etwa 600 × 600 für ein Formular oder Profil.|Deixe uma foto com um tamanho exato em pixels, como 600 × 600 para um formulário ou perfil.
Make a photo smaller than 200 KB, or the size a form asks for.|Deja una foto por debajo de 200 KB, o del tamaño que pida un formulario.|Passez une photo sous 200 Ko, ou à la taille demandée par un formulaire.|Mach ein Foto kleiner als 200 KB, oder so klein, wie ein Formular es verlangt.|Deixe uma foto abaixo de 200 KB, ou do tamanho que um formulário pede.
HEIC to JPG|HEIC a JPG|HEIC en JPG|HEIC in JPG|HEIC para JPG
HEIC to PDF|HEIC a PDF|HEIC en PDF|HEIC in PDF|HEIC para PDF
JPG to PDF|JPG a PDF|JPG en PDF|JPG in PDF|JPG para PDF
PDF to JPG|PDF a JPG|PDF en JPG|PDF in JPG|PDF para JPG
WebP to PNG|WebP a PNG|WebP en PNG|WebP in PNG|WebP para PNG
Merge PDF|Unir PDF|Fusionner PDF|PDF zusammenfügen|Juntar PDF
Split PDF|Dividir PDF|Diviser PDF|PDF teilen|Dividir PDF
Compress PDF|Comprimir PDF|Compresser PDF|PDF verkleinern|Comprimir PDF
Sign PDF|Firmar PDF|Signer PDF|PDF unterschreiben|Assinar PDF
Video to GIF|Vídeo a GIF|Vidéo en GIF|Video in GIF|Vídeo para GIF
Open RAR, 7Z and ZIP|Abrir RAR, 7Z y ZIP|Ouvrir RAR, 7Z et ZIP|RAR, 7Z und ZIP öffnen|Abrir RAR, 7Z e ZIP
Turn iPhone photos into JPGs that open anywhere, one or many at a time.|Convierte fotos de iPhone en JPG que se abren en todas partes, una o muchas a la vez.|Transformez les photos d'iPhone en JPG lisibles partout, une ou plusieurs à la fois.|Mach aus iPhone-Fotos JPGs, die sich überall öffnen lassen, einzeln oder viele auf einmal.|Transforme fotos do iPhone em JPGs que abrem em qualquer lugar, uma ou várias de uma vez.
Put iPhone photos into one PDF, in the order you like.|Reúne fotos de iPhone en un PDF, en el orden que quieras.|Réunissez des photos d'iPhone dans un PDF, dans l'ordre voulu.|Pack iPhone-Fotos in ein PDF, in deiner Reihenfolge.|Junte fotos do iPhone em um PDF, na ordem que quiser.
Put photos and pictures into one PDF, with the page size you pick.|Reúne fotos e imágenes en un PDF, con el tamaño de página que elijas.|Réunissez photos et images dans un PDF, au format de page choisi.|Pack Fotos und Bilder in ein PDF, mit der Seitengröße deiner Wahl.|Junte fotos e imagens em um PDF, com o tamanho de página que escolher.
Turn every page of a PDF into a sharp picture, or only the pages you pick.|Convierte cada página de un PDF en una imagen nítida, o solo las que elijas.|Transformez chaque page d'un PDF en image nette, ou seulement celles de votre choix.|Mach aus jeder PDF-Seite ein scharfes Bild, oder nur aus den Seiten, die du wählst.|Transforme cada página de um PDF em uma imagem nítida, ou só as que escolher.
Turn WebP pictures into PNGs, with see-through parts kept.|Convierte imágenes WebP en PNG y conserva las partes transparentes.|Transformez des images WebP en PNG, transparence conservée.|Mach aus WebP-Bildern PNGs, durchsichtige Teile bleiben erhalten.|Transforme imagens WebP em PNG, mantendo as partes transparentes.
Join PDFs into one, in the order you like.|Une varios PDF en uno, en el orden que quieras.|Réunissez des PDF en un seul, dans l'ordre voulu.|Füge PDFs zu einem zusammen, in deiner Reihenfolge.|Junte PDFs em um só, na ordem que quiser.
Take out the pages you want, or turn every page into its own PDF.|Saca las páginas que quieras o convierte cada una en un PDF.|Sortez les pages voulues, ou faites de chaque page un PDF.|Nimm die Seiten heraus, die du willst, oder mach aus jeder Seite ein PDF.|Tire as páginas que quiser, ou faça de cada página um PDF.
Make a PDF smaller, or small enough for an email. Text stays sharp.|Reduce un PDF, o lo justo para un correo. El texto sigue nítido.|Allégez un PDF, ou juste assez pour un e-mail. Le texte reste net.|Mach ein PDF kleiner, oder klein genug für eine E-Mail. Text bleibt scharf.|Diminua um PDF, ou o bastante para um e-mail. O texto continua nítido.
Draw your signature, or use a picture of it, and put it on the page.|Dibuja tu firma, o usa una foto de ella, y ponla en la página.|Dessinez votre signature, ou prenez-en une photo, et posez-la sur la page.|Zeichne deine Unterschrift oder nimm ein Bild davon und setze sie auf die Seite.|Desenhe sua assinatura, ou use uma foto dela, e coloque na página.
Get the words out of a PDF, to copy or save.|Saca el texto de un PDF para copiarlo o guardarlo.|Récupérez le texte d'un PDF, à copier ou enregistrer.|Hol den Text aus einem PDF, zum Kopieren oder Speichern.|Tire o texto de um PDF, para copiar ou salvar.
Pick the part you want and turn it into a GIF.|Elige la parte que quieras y conviértela en GIF.|Choisissez le passage voulu et faites-en un GIF.|Wähle den Teil, den du willst, und mach ein GIF daraus.|Escolha a parte que quiser e transforme em GIF.
See what's inside and take out the files you need.|Mira qué hay dentro y saca los archivos que necesites.|Regardez ce qu'il contient et sortez les fichiers voulus.|Sieh nach, was drin ist, und hol die Dateien heraus, die du brauchst.|Veja o que há dentro e tire os arquivos de que precisa.
It's free, with no sign-up|Es gratis y sin registro|Gratuit, sans inscription|Kostenlos, ohne Anmeldung|É grátis e sem cadastro
Works without a connection|Funciona sin conexión|Fonctionne sans connexion|Funktioniert ohne Verbindung|Funciona sem conexão
Full size, right way up|Tamaño completo y bien orientadas|Taille réelle, bien orientées|Volle Größe, richtig herum|Tamanho total e na posição certa
Your original stays as it was|El original no cambia|L'original reste intact|Das Original bleibt, wie es war|O original não muda
Keep the location|Conservar la ubicación|Garder le lieu|Ort behalten|Manter o local
Off takes out where it was taken. The date stays.|Si no, se quita dónde se tomó. La fecha se queda.|Sinon, le lieu de la photo est retiré. La date reste.|Sonst wird der Aufnahmeort entfernt. Das Datum bleibt.|Senão, o local da foto é removido. A data fica.
Anyone you send it to can see where it was taken.|Quien la reciba podrá ver dónde se tomó.|Ceux qui la reçoivent verront où elle a été prise.|Wer es bekommt, kann sehen, wo es aufgenommen wurde.|Quem receber poderá ver onde foi tirada.
Free, does more|Gratis y hace más|Gratuite et plus complète|Gratis, kann mehr|Grátis e faz mais
Download|Descargar|Télécharger|Laden|Baixar
Get the Windows app|Obtener la app de Windows|Obtenir l'appli Windows|Windows-App holen|Obter o app do Windows
Free and open source|Gratis y de código abierto|Gratuit et open source|Kostenlos und Open Source|Grátis e de código aberto
License|Licencia|Licence|Lizenz|Licença
Ready to use without a connection|Listo para usar sin conexión|Prête à servir sans connexion|Funktioniert jetzt auch ohne Internet|Pronto para usar sem conexão
Light|Claro|Clair|Hell|Claro
Dark|Oscuro|Sombre|Dunkel|Escuro
Add to home screen|Añadir a la pantalla de inicio|Ajouter à l'écran d'accueil|Zum Startbildschirm hinzufügen|Adicionar à tela inicial
Keep it on your phone|Tenlo en tu teléfono|Gardez-la sur votre téléphone|Auf dem Handy behalten|Tenha no seu celular
Works offline|Funciona sin conexión|Fonctionne hors ligne|Geht auch offline|Funciona offline
Hide this tip|Ocultar este consejo|Masquer ce conseil|Tipp ausblenden|Ocultar esta dica
Add it to your home screen|Añádelo a tu pantalla de inicio|Ajoutez-la à l'écran d'accueil|Zum Startbildschirm hinzufügen|Adicione à tela inicial
Tap Share|Toca Compartir|Touchez Partager|Auf Teilen tippen|Toque em Compartilhar
In Safari|En Safari|Dans Safari|In Safari|No Safari
In Chrome|En Chrome|Dans Chrome|In Chrome|No Chrome
In Firefox|En Firefox|Dans Firefox|In Firefox|No Firefox
In Samsung Internet|En Samsung Internet|Dans Samsung Internet|In Samsung Internet|No Samsung Internet
Beside the address|Junto a la dirección|À côté de l'adresse|Neben der Adresse|Ao lado do endereço
Beside the address. No dots? Start at step 2.|Junto a la dirección. ¿No hay puntos? Empieza en el paso 2.|À côté de l'adresse. Pas de points ? Commencez à l'étape 2.|Neben der Adresse. Keine Punkte? Bei Schritt 2 beginnen.|Ao lado do endereço. Sem pontos? Comece no passo 2.
The square with an arrow, in the address bar|El cuadrado con una flecha, en la barra de direcciones|Le carré avec une flèche, dans la barre d'adresse|Das Quadrat mit Pfeil in der Adressleiste|O quadrado com uma seta, na barra de endereço
The square with an arrow, in the browser's bar|El cuadrado con una flecha, en la barra del navegador|Le carré avec une flèche, dans la barre du navigateur|Das Quadrat mit Pfeil in der Browserleiste|O quadrado com uma seta, na barra do navegador
Scroll down to find it|Baja para encontrarlo|Faites défiler pour le trouver|Nach unten scrollen|Role para baixo para achar
Scroll down to find it, or tap View More|Baja para encontrarlo o toca Ver más|Faites défiler, ou touchez Afficher plus|Nach unten scrollen oder auf Mehr anzeigen tippen|Role para baixo ou toque em Ver mais
In the browser's bar or its menu|En la barra del navegador o en su menú|Dans la barre du navigateur ou son menu|In der Browserleiste oder im Menü|Na barra do navegador ou no menu
Not there? Open this page in Safari.|¿No está? Abre esta página en Safari.|Absent ? Ouvrez cette page dans Safari.|Nicht da? Diese Seite in Safari öffnen.|Não está lá? Abra esta página no Safari.
Open this page in Safari|Abre esta página en Safari|Ouvrez cette page dans Safari|Diese Seite in Safari öffnen|Abra esta página no Safari
Open this page in Chrome|Abre esta página en Chrome|Ouvrez cette page dans Chrome|Diese Seite in Chrome öffnen|Abra esta página no Chrome
An app's built-in browser can't add it|El navegador dentro de una app no puede añadirla|Le navigateur d'une autre app ne peut pas l'ajouter|Der Browser in einer App kann das nicht|O navegador dentro de um app não consegue
Tap Add there|Toca Añadir allí|Touchez Ajouter là-bas|Dort auf Hinzufügen tippen|Toque em Adicionar lá
It shows you the next steps|Te muestra los siguientes pasos|La suite s'affiche|Dort stehen die nächsten Schritte|Lá aparecem os próximos passos
Tap the three lines|Toca las tres líneas|Touchez les trois lignes|Auf die drei Striche tippen|Toque nas três linhas
At the bottom right|Abajo a la derecha|En bas à droite|Unten rechts|Embaixo à direita
Tap Add to|Toca Añadir a|Touchez Ajouter à|Auf Hinzufügen zu tippen|Toque em Adicionar a
Then choose Home screen|Luego elige Pantalla de inicio|Puis choisissez Écran d'accueil|Dann Startbildschirm wählen|Depois escolha Tela inicial
Then tap Install|Luego toca Instalar|Puis touchez Installer|Dann auf Installieren tippen|Depois toque em Instalar
Tap the three dots|Toca los tres puntos|Touchez les trois points|Auf die drei Punkte tippen|Toque nos três pontos
The square with an arrow|El cuadrado con una flecha|Le carré avec une flèche|Das Quadrat mit Pfeil|O quadrado com uma seta
Tap Add to Home Screen|Toca Añadir a pantalla de inicio|Touchez Sur l'écran d'accueil|Auf Zum Home-Bildschirm tippen|Toque em Adicionar à Tela de Início
Open the browser's menu|Abre el menú del navegador|Ouvrez le menu du navigateur|Browser-Menü öffnen|Abra o menu do navegador
Often three dots, at the top or bottom|Suelen ser tres puntos, arriba o abajo|Souvent trois points, en haut ou en bas|Oft drei Punkte, oben oder unten|Geralmente três pontos, em cima ou embaixo
Tap Add to home screen|Toca Añadir a la pantalla de inicio|Touchez Ajouter à l'écran d'accueil|Auf Zum Startbildschirm hinzufügen tippen|Toque em Adicionar à tela inicial
Some browsers call it Install|Algunos navegadores lo llaman Instalar|Certains navigateurs disent Installer|Manche Browser nennen es Installieren|Alguns navegadores chamam de Instalar
Not ready to use without a connection yet. Leave the page open for a moment.|Aún no funciona sin conexión. Deja la página abierta un momento.|Pas encore prête sans connexion. Laissez la page ouverte un instant.|Funktioniert noch nicht ohne Internet. Lass die Seite kurz offen.|Ainda não funciona sem conexão. Deixe a página aberta um momento.
This PDF has a password|Este PDF tiene contraseña|Ce PDF a un mot de passe|Dieses PDF hat ein Passwort|Este PDF tem senha
Password|Contraseña|Mot de passe|Passwort|Senha
That password didn't work. Try again.|Esa contraseña no funciona. Prueba otra vez.|Mot de passe incorrect. Réessayez.|Das Passwort stimmt nicht. Noch einmal.|Senha incorreta. Tente de novo.
Options|Opciones|Options|Optionen|Opções
Name|Nombre|Nom|Name|Nome
Dark mode|Modo oscuro|Mode sombre|Dunkel|Modo escuro
Drop photos here|Suelta aquí las fotos|Déposez les photos ici|Fotos hier ablegen|Solte as fotos aqui
Drop PDFs here|Suelta aquí los PDF|Déposez les PDF ici|PDFs hier ablegen|Solte os PDFs aqui
Drop a PDF here|Suelta un PDF aquí|Déposez un PDF ici|PDF hier ablegen|Solte um PDF aqui
Drop a video or GIF here|Suelta aquí un vídeo o GIF|Déposez une vidéo ou un GIF ici|Video oder GIF hier ablegen|Solte um vídeo ou GIF aqui
or click to choose|o haz clic para elegir|ou cliquez pour choisir|oder zum Auswählen klicken|ou clique para escolher
Drop more files here|Suelta más archivos aquí|Déposez d'autres fichiers ici|Weitere Dateien hier ablegen|Solte mais arquivos aqui
Then click the pages you want|Luego haz clic en las páginas que quieras|Puis cliquez sur les pages voulues|Dann die gewünschten Seiten anklicken|Depois clique nas páginas que quer
Click the pages you want. They go into a new PDF.|Haz clic en las páginas que quieras. Van a un PDF nuevo.|Cliquez sur les pages voulues. Elles vont dans un nouveau PDF.|Klicke die gewünschten Seiten an. Sie kommen in ein neues PDF.|Clique nas páginas que quer. Elas vão para um novo PDF.
Get the full app, free|Consigue la app completa, gratis|Obtenez l'appli complète, gratuite|Hol dir die ganze App, gratis|Baixe o app completo, grátis
Word and Excel files|Archivos de Word y Excel|Fichiers Word et Excel|Word- und Excel-Dateien|Arquivos do Word e Excel
Reads scanned pages|Lee páginas escaneadas|Lit les pages scannées|Liest gescannte Seiten|Lê páginas digitalizadas
Right-click in File Explorer|Clic derecho en el Explorador|Clic droit dans l'Explorateur|Rechtsklick im Explorer|Clique direito no Explorador
Download for Windows|Descargar para Windows|Télécharger pour Windows|Für Windows laden|Baixar para Windows
Hide this|Ocultar esto|Masquer|Ausblenden|Ocultar isto
On a Windows PC?|¿Tienes un PC con Windows?|Un PC sous Windows ?|Windows-PC?|Tem um PC com Windows?
Get the full app|Consigue la app completa|Obtenez l'appli complète|Hol dir die ganze App|Baixe o app completo
Source code|Código fuente|Code source|Quellcode|Código-fonte
Skip this file|Omitir|Passer|Überspringen|Pular
Couldn't open {}|No se pudo abrir {}|Impossible d'ouvrir {}|{} lässt sich nicht öffnen|Não foi possível abrir {}
{} files left out|{} archivos omitidos|{} fichiers écartés|{} Dateien ausgelassen|{} arquivos ignorados
That didn't work|No ha funcionado|Ça n'a pas marché|Das hat nicht geklappt|Não deu certo
It may be damaged, or not really a PDF.|Puede estar dañado o no ser un PDF.|Il est peut-être abîmé, ou ce n'est pas un PDF.|Vielleicht beschädigt oder gar kein PDF.|Pode estar danificado ou não ser um PDF.
It may be damaged, or not really a GIF.|Puede estar dañado o no ser un GIF.|Il est peut-être abîmé, ou ce n'est pas un GIF.|Vielleicht beschädigt oder gar kein GIF.|Pode estar danificado ou não ser um GIF.
This phone can't read this kind of picture.|Este teléfono no puede leer este tipo de imagen.|Ce téléphone ne lit pas ce type d'image.|Dieses Handy kann diese Art Bild nicht lesen.|Este celular não lê este tipo de imagem.
This computer can't read this kind of picture.|Este ordenador no puede leer este tipo de imagen.|Cet ordinateur ne lit pas ce type d'image.|Dieser Computer kann diese Art Bild nicht lesen.|Este computador não lê este tipo de imagem.
This phone can't read this kind of video.|Este teléfono no puede leer este tipo de vídeo.|Ce téléphone ne lit pas ce type de vidéo.|Dieses Handy kann diese Art Video nicht lesen.|Este celular não lê este tipo de vídeo.
This computer can't read this kind of video.|Este ordenador no puede leer este tipo de vídeo.|Cet ordinateur ne lit pas ce type de vidéo.|Dieser Computer kann diese Art Video nicht lesen.|Este computador não lê este tipo de vídeo.
This browser can't make an MP4. Try Chrome, or Safari on an iPhone.|Este navegador no puede crear un MP4. Prueba Chrome, o Safari en un iPhone.|Ce navigateur ne peut pas créer de MP4. Essayez Chrome, ou Safari sur iPhone.|Dieser Browser kann kein MP4 erstellen. Nimm Chrome oder auf dem iPhone Safari.|Este navegador não cria MP4. Tente o Chrome, ou o Safari no iPhone.
The PDF part of the app didn't load. Check the connection and open the page again. A very old browser can't run it.|La parte de PDF no se ha cargado. Revisa la conexión y abre la página otra vez. Un navegador muy antiguo no puede usarla.|La partie PDF n'a pas pu se charger. Vérifiez la connexion et rouvrez la page. Un navigateur trop ancien ne convient pas.|Der PDF-Teil wurde nicht geladen. Prüfe die Verbindung und öffne die Seite neu. Mit sehr alten Browsern geht es nicht.|A parte de PDF não carregou. Verifique a conexão e abra a página de novo. Navegadores muito antigos não funcionam.
The file couldn't be read. Try adding it again.|No se pudo leer el archivo. Añádelo otra vez.|Le fichier n'a pas pu être lu. Ajoutez-le à nouveau.|Die Datei ließ sich nicht lesen. Füge sie noch einmal hinzu.|Não foi possível ler o arquivo. Adicione de novo.
Something went wrong. With very big files, try fewer at a time.|Algo ha fallado. Si los archivos son muy grandes, prueba con menos.|Un problème est survenu. Avec de très gros fichiers, essayez-en moins à la fois.|Etwas ist schiefgegangen. Nimm bei sehr großen Dateien weniger auf einmal.|Algo deu errado. Com arquivos muito grandes, tente menos de cada vez.
{} couldn't be read. Take it off the list and try again.|No se pudo leer {}. Quítalo de la lista y prueba otra vez.|{} n'a pas pu être lu. Retirez-le de la liste et réessayez.|{} ließ sich nicht lesen. Nimm es aus der Liste und versuch es noch einmal.|Não foi possível ler {}. Tire da lista e tente de novo.
`;
const lang = () => { const l = keep.get("lang"); if (LANGS[l]) return l; for (const x of navigator.languages || [navigator.language || "en"]) { const k = x.slice(0, 2).toLowerCase(); if (LANGS[k]) return k; } return "en"; };
let LANG = "en", EXACT = new Map(), SHAPES = [];
function setLang() {
  LANG = lang(); document.documentElement.lang = LANG; EXACT = new Map(); SHAPES = []; const c = Object.keys(LANGS).indexOf(LANG); if (!c) return;
  for (const row of SAID.split("\n")) { const w = row.split("|"); if (w.length < 5) continue; if (w[0].includes("{}")) SHAPES.push([new RegExp("^" + w[0].split("{}").map(s => s.replace(/[.*+?^$()[\]\\]/g, "\\$&")).join("(.+)") + "$"), w[c]]); else EXACT.set(w[0], w[c]); }
}
/** Something the page says, in the language that's on. "3 pages · 25 KB" goes piece by piece. */
function tr(s) {
  if (LANG === "en" || typeof s !== "string" || s.length < 2) return s; if (EXACT.has(s)) return EXACT.get(s); if (s === "EXPORT") return EXACT.get("Export").toUpperCase();
  if (s.includes(" · ")) return s.split(" · ").map(tr).join(" · ");
  for (const [re, said] of SHAPES) { const m = re.exec(s); if (m) { let i = 1; return said.replace(/\{\}/g, () => m[i++]); } } return s;
}
setLang();
