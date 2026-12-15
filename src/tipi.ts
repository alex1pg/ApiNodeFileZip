export type Order = {Id:string, nome:string, status: "Pending" | " Ready"} //nome max 50 char
/*
file JSON esempio che invia l'utente:
{
    {id: "0", nome:"babbo natale", status:"Pending"}, //esempio crea
    {id: "1111111", nome:"mamma natale", status:"Ready"}, //esempio update
}

fate il controllo del id, se esiste update altrimenti crea
restituite
{
    {id: "0000001", nome:"babbo natale", status:"Pending"}, //esempio crea
    {id: "1111111", nome:"mamma natale", status:"Ready"},
}
*/