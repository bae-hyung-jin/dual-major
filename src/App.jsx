import CourseForm from "./components/CourseForm";
import Navbar from "./components/Nav";
import "./App.css"


function App(){
  return (
    <div className="App">
      <Navbar />
      <h1>학점계산기</h1>
      <CourseForm />
    </div>
  );
}

export default App;