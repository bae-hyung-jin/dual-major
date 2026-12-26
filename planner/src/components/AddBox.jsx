// "넣기" 상자. 이미 넣은 것이 있으면 접어 두고, 버튼을 누르면 펼침. onToggle이 없으면 늘 펼쳐져 있음
function AddBox({ title, moreTitle, isOpen, onToggle, children }) {
  if (!isOpen) {
    return <button type="button" className="sub-btn add-more" id="add" onClick={onToggle}>{moreTitle}</button>;
  }

  return (
    <section className="panel add-box" id="add">
      <div className="add-title">
        <h2>{title}</h2>
        {onToggle && <button type="button" className="sub-btn" onClick={onToggle}>접기</button>}
      </div>
      {children}
    </section>
  );
}

export default AddBox;
