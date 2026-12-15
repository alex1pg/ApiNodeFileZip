# set progetto

per prima cosa aprire il file .env e inserire la variabili richieste

in sql server creare la tabella con la seguente query

'''

start

/****** Oggetto: Table [dbo].[Orders]    Data dello script 15/12/2026 16:07:51 ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Orders](
	[Id] [uniqueidentifier] NOT NULL,
	[Status] [varchar](7) NOT NULL,
	[Nome] [varchar](50) NULL,
PRIMARY KEY CLUSTERED
(
	[Id] ASC
)WITH (STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[Orders]  WITH CHECK ADD CHECK  (([Status]='Ready' OR [Status]='Pending'))
GO

'''

e poi si potrà avviare il progetto con npm start

# come provare i 3 livelli

## livello 2

### prova

creare i file json, per creare un ordine settare Id a "0", mettere i file json in un file zip di nome "ordini.zip", aprire il prompt dei comandi sulla cartella che contine il file zip e poi eseguire

'''

curl.exe -F "file=@ordini.zip" http://127.0.0.1:3000/orders/import

'''


### limiti

bisogna settare un limite di grandezza, admzip è usato per i file zip piccoli

## livello 3

### prova

Per provarlo avviare il server e poi aprire il prompt dei comandi su una cartella, eseguire il seguente comando
'''

curl.exe -o ordini.zip http://127.0.0.1:3000/getorders

'''

questo scaricherà un file zip con i file json degl ordini

### limiti

è tutto fatto sul server, il server sceglie quanti ordini per file, il limite, sarebbe bello lo scegliesse il client
