Talking Avatar 3D optimizat prin LLM



1\. Descrierea proiectului



Proiectul Talking Avatar 3D optimizat prin LLM reprezintă o aplicație interactivă care integrează un model lingvistic de mari dimensiuni (LLM) cu un avatar tridimensional capabil să comunice vocal cu utilizatorul.



Scopul aplicației este de a demonstra integrarea inteligenței artificiale conversaționale cu grafica 3D și animația facială în timp real.



Utilizatorul poate introduce un mesaj, iar avatarul generează un răspuns cu ajutorul unui model LLM local, îl redă vocal și animează mișcarea gurii în timpul vorbirii.



2\. Funcționalități



Interacțiune conversațională cu utilizatorul.



Generarea răspunsurilor folosind un model LLM local.



Suport pentru limba română și limba engleză.



Redarea vocală a răspunsurilor.



Avatar 3D interactiv, afișat în browser.



Animație facială sincronizată aproximativ cu vorbirea.



Comunicare între interfața web și serverul local.



3\. Tehnologii utilizate



Tehnologie



Rol



Python



Logica aplicației backend



FastAPI



Server și API



Ollama



Rularea locală a modelului lingvistic



Qwen 2.5 3B



Generarea răspunsurilor



JavaScript



Logica interfeței și animației



Three.js



Randarea avatarului 3D



HTML și CSS



Structura și aspectul interfeței



Web Speech API



Redarea vocală în browser



4\. Arhitectura aplicației



Aplicația este alcătuită din trei componente principale:



Backend: gestionează comunicarea cu modelul lingvistic prin intermediul Ollama și transmite răspunsurile către interfața web.



Frontend: gestionează interacțiunea cu utilizatorul, afișarea avatarului și redarea vocală.



Componenta 3D: utilizează Three.js pentru afișarea și animarea avatarului.



Fluxul de funcționare:



Utilizator → Interfață web → FastAPI → Ollama / Qwen 2.5 3B → Răspuns text → Sinteză vocală → Animație facială.



5\. Instalare și rulare



Cerințe



Windows 10 sau Windows 11



Python 3.10+



Ollama instalat



Modelul Qwen 2.5 3B descărcat



Browser web modern



Conexiune la internet pentru resursele externe ale interfeței



Pași de pornire



Instalați Ollama.



Descărcați modelul:

ollama pull qwen2.5:3b



Porniți serviciul Ollama.



Configurați fișierul .env pe baza .env.example.



Porniți aplicația folosind start\_windows.bat.



Accesați în browser:



http://127.0.0.1:8000



6\. Animația facială



Mișcarea gurii este realizată printr-un sistem de animație bazat pe forme faciale (viseme) și evenimentele de vorbire furnizate de browser.



Sistemul estimează tranzițiile dintre formele gurii pe baza caracterelor și a vocalelor din text, utilizând evenimentele de delimitare ale vorbirii.



Această metodă oferă o sincronizare aproximativă între voce și mișcarea buzelor, fără a reprezenta o analiză fonetică exactă.



7\. Optimizare



Pentru a putea rula aplicația pe un calculator cu resurse hardware limitate, a fost ales un model lingvistic compact, Qwen 2.5 3B.



Utilizarea unui model local reduce dependența de servicii AI externe și permite procesarea conversațiilor fără transmiterea mesajelor către un API cloud.



8\. Limitări și dezvoltări viitoare



Sincronizarea buzelor este estimativă, nu bazată pe foneme exacte.



Calitatea răspunsurilor depinde de modelul lingvistic utilizat.



Aspectul avatarului poate fi îmbunătățit prin integrarea unui model 3D uman realist.



Pot fi adăugate expresii faciale, clipit și mișcări naturale ale capului.



Sincronizarea vocală poate fi îmbunătățită prin integrarea unui sistem dedicat de conversie text-fonem și generare a visemelor.



9\. Concluzie



Proiectul demonstrează posibilitatea integrării unui model lingvistic local cu un avatar 3D interactiv, folosind tehnologii web și instrumente open-source.



Aplicația reprezintă o bază pentru dezvoltarea unor asistenți virtuali capabili să comunice vocal și vizual cu utilizatorii.

