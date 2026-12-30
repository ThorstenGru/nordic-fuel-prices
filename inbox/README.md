Hier die CSV-Datei "Spritpreisdeckel" aus dem Mobilithek-Portal hochladen (GitHub: Add file > Upload files, Commit auf main).
Der Workflow "Spritpreisdeckel" prüft sie und übernimmt den Wert in web/de_price_cap.json. Testdaten werden nie gespeichert.
Der erste gueltige Wert ohne Warnung schaltet die Anzeige selbst ein. Notausschalter: "enabled": false in web/de_price_cap.json.
Der Name ist egal, er muss auf .csv enden. Alte Dateien können liegen bleiben.
