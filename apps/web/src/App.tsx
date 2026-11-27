import "./App.css"

function App() {
  return (
    <>
      <h1 className="text-4xl font-bold">Caption Generator</h1>
      <div className="flex space-x-2">
        <input className="border p-2" type="text" />
        <button className="bg-blue-500 text-white p-2" type="button">
          Generate
        </button>
      </div>
      <div className="flex space-x-2">
        <img
          src=""
          height="200"
          width="200"
          alt="Generated caption"
          className="border"
        />
        <span className="text-lg font-medium">Caption</span>
      </div>
    </>
  )
}

export default App
