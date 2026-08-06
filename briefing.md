# Briefing del Proyecto: Plataforma de Escape Room de Rol

## Concepto Principal
Una plataforma o "motor" multijugador que combina la inmersión narrativa de los juegos de rol clásicos con la urgencia y resolución de puzles de las *escape rooms*. Los usuarios pueden crear, dirigir y jugar sus propias historias (ciencia ficción, fantasía, misterio, etc.).

## 1. Mecánicas Fundamentales (Core System)
*   **Sistema de Creación por Puntos:** En lugar de clases rígidas (ej. "Mago" o "Hacker"), el juego utiliza un sistema de puntos de atributo base (Lógica, Percepción, Interacción, etc.). El creador de la partida (Game Master) adapta el nombre de estas habilidades a la ambientación de su historia.
*   **Puzles Híbridos (Modular + IA Generativa):** Para garantizar que los puzles tengan sentido lógico y puedan resolverse, la estructura del puzle está basada en módulos fijos y testeados (ej. "Contraseña de 4 dígitos en el entorno"). La IA Generativa se encarga de cambiar la "piel" visual y textual del puzle basándose en el guion del creador para que encaje perfectamente en la historia.
*   **Información Asimétrica Forzada:** Diseñado para incentivar la comunicación constante por voz/chat. Los jugadores ven cosas diferentes en sus pantallas dependiendo de sus habilidades, ubicación o inventario, obligándolos a cooperar para resolver los escenarios.

## 2. El Game Master (GM)
*   **Enfoque de Rol Clásico en Vivo:** La sesión es dirigida en tiempo real por un Game Master humano.
*   **Panel del GM (Dashboard):** El GM tiene una vista omnisciente (cámaras/mapa). Puede activar o desactivar filtros de asimetría, inyectar módulos de puzle pre-creados sobre la marcha y monitorizar a todos los jugadores.
*   **Control de NPCs:** El GM puede usar la IA para que interprete a personajes secundarios (NPCs) en base a un *prompt*, pero tiene un botón de control (Override) para asumir el rol y hablar por ellos directamente cuando la historia requiere un toque humano.

## 3. Interfaz de Usuario y Estilo (UI / Vibe)
*   **Diseño Dinámico (Camaleón):** La interfaz no tiene un estilo único bloqueado. Se adapta al módulo de la historia elegida mediante *skins*, soportando apariencias Tecnológicas/Cyber, Mágicas/Antiguas o Neutrales/Minimalistas para ajustarse perfectamente al ambiente.

## 4. Progresión y Ecosistema (Meta-Juego)
Para mantener a la comunidad comprometida a largo plazo, el juego implementa tres sistemas simultáneos:
*   **Progresión del Meta-Avatar:** Los jugadores ganan experiencia y cosméticos para su perfil global en la plataforma al superar salas, sin importar la ambientación.
*   **Reputación de Game Masters:** Los GMs son valorados por los jugadores al terminar la sesión. Un GM con alta reputación obtiene visibilidad en la plataforma y acceso a herramientas avanzadas.
*   **Inventario del Multiverso:** Ciertos objetos cosméticos o reliquias conseguidos en una sala (ej. una espada de fantasía) pueden llevarse de forma estética a otras partidas, creando un sentido de continuidad entre distintas historias.

## 5. Arquitectura y Accesibilidad
*   **Plataforma Web:** El juego se ejecuta completamente en el navegador. Esto elimina la barrera de descarga, permitiendo a los jugadores unirse a la partida de un GM instantáneamente mediante un enlace, garantizando máxima accesibilidad en cualquier dispositivo.

## 6. Monetización
*   **Modelo Gratuito (Inicial):** El proyecto nace como una plataforma completamente gratuita, centrada en construir una base de jugadores sólida y testear las mecánicas. Se deja abierta la puerta a una futura monetización puramente estética o premium.

---
*Fase de diseño conceptual (briefing) completada. Siguiente paso: Prototipado técnico.*
