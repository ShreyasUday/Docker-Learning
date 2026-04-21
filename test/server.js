import app from "./app.js"

const port = process.env.PORT || 8000

app.get("/", (req,res)=>{
    res.json({message:"helleww"})
})

app.listen(`${port}`,()=>{
    console.log("listening on 8000")
})