// 定義支出與收入的分類項目
const categories = {
    expense: ["飲食", "交通", "娛樂", "購物", "其他"],
    income: ["薪資", "獎金", "投資", "兼職", "其他"] // 這裡可以自由修改你的收入分類！
};
const monthFilter = document.getElementById("monthFilter");
const filterType = document.getElementById("filterType");
const themeBtn = document.getElementById("themeBtn");
const incomeAmount = document.getElementById("incomeAmount");
const expenseAmount = document.getElementById("expenseAmount");
const balanceAmount = document.getElementById("balanceAmount");

const typeInput = document.getElementById("typeInput");
const addBtn = document.getElementById("addBtn");
const expenseList = document.getElementById("expenseList");

const categoryInput = document.getElementById("categoryInput");
const amountInput = document.getElementById("amountInput");
const dateInput = document.getElementById("dateInput");
const totalAmount = document.getElementById("totalAmount");

let chart;
let incomeTotal = 0;
let expenseTotal = 0;
let total = 0;
let editIndex = null;


// 讀取 localStorage
let expenses = [];

const savedExpenses = localStorage.getItem("expenses");

if (savedExpenses) {
    expenses = JSON.parse(savedExpenses);
}

console.log(expenses);

expenseList.innerHTML = "";

// 顯示資料函式
function renderExpenses() {

    expenseList.innerHTML = "";

    incomeTotal = 0;
    expenseTotal = 0;
    total = 0;

    // 修正點 1：把第二個參數 index 傳進來，後面刪除、編輯才抓得到是哪一筆
    expenses.forEach(function (expense, index) {

        // 修正點 2：月份篩選要搬進迴圈內！不符合的直接 return 掉（跳過這筆）
        if (
            monthFilter.value &&
            !expense.date.startsWith(monthFilter.value)
        ) {
            return; // 在 forEach 內代表 skip 這筆資料
        }

        //  修正點 3：類別篩選（HTML 內有這個選單，順便幫你把連動邏輯補上）
        if (filterType.value !== "all" && expense.type !== filterType.value) {
            return;
        }

        // 統計金額（只統計有通過篩選的，或者是你想統計全部？這邊先依畫面顯示為主）
        if (expense.type === "income") {
            incomeTotal += Number(expense.amount);
        }
        if (expense.type === "expense") {
            expenseTotal += Number(expense.amount);
        }

        //  修正點 4：把產生 HTML 列表的程式碼「搬進迴圈內部」
        const li = document.createElement("li");

        li.innerHTML = `
        <div class="expense-item">
            <div class="expense-left">
                <h3>${expense.category}</h3>
                <p>${expense.date}</p>
            </div>
            
            <div class="expense-right">
                <span>$${expense.amount}</span>
                <div class="action-buttons">
                    <button class="editBtn" onclick="startEdit(${index})">編輯</button>
                    <button class="deleteBtn">刪除</button>
                </div>
            </div> 
        </div>       
        `;



        // 刪除功能
        const deleteBtn = li.querySelector(".deleteBtn");
        deleteBtn.addEventListener("click", function () {
            expenses.splice(index, 1);
            localStorage.setItem("expenses", JSON.stringify(expenses));
            renderExpenses();
        });

        expenseList.appendChild(li);
    }); //  這裡才是 forEach 迴圈的真正結尾！

    // 更新畫面上的總金額（要放在迴圈外面，等全部算完再更新）
    incomeAmount.textContent = `$${incomeTotal}`;
    expenseAmount.textContent = `$${expenseTotal}`;
    balanceAmount.textContent = `$${incomeTotal - expenseTotal}`;

    renderChart();
}


// 新增或更新記帳
addBtn.addEventListener("click", function () {

    const type = typeInput.value;
    const category = categoryInput.value;
    const amount = amountInput.value;
    const date = dateInput.value;

    // 簡單防呆：如果沒填金額或日期，就跳出警告不執行
    if (!amount || !date) {
        alert("請輸入金額和日期！");
        return;
    }

    const expense = {
        type: type,
        category: category,
        amount: amount,
        date: date
    };

    if (editIndex !== null) {
        expenses[editIndex] = expense;
        editIndex = null;
        addBtn.textContent = "新增記帳";
    } else {
        expenses.push(expense);
    }

    localStorage.setItem("expenses", JSON.stringify(expenses));

    renderExpenses();

    //  這裡就是「第四步」修改的地方：重設所有輸入欄位
    typeInput.value = "expense";     // 讓類型回到預設的「支出」

    // 讓分類選單也同步刷回「支出」的預設選項（飲食、交通等）
    categoryInput.innerHTML = "";
    categories.expense.forEach(function (cat) {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        categoryInput.appendChild(option);
    });

    amountInput.value = "";          // 清空金額輸入框
    dateInput.value = "";            // 清空日期輸入框
});
// 初始載入
renderExpenses();

filterType.addEventListener("change", function () {

    renderExpenses();
});

// 當切換「支出」或「收入」時，動態改變分類選項
typeInput.addEventListener("change", function () {
    const selectedType = typeInput.value; // 取得目前選的是 expense 還是 income
    const currentCategories = categories[selectedType]; // 取得對應的分類陣列

    // 先清空原本舊的選項
    categoryInput.innerHTML = "";

    // 根據新的分類陣列，用迴圈把新的 <option> 一個個做出來塞進去
    currentCategories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryInput.appendChild(option);
    });
});


monthFilter.addEventListener("change", function () {

    renderExpenses();
});





// 圓餅圖：跟著篩選連動版
function renderChart() {
    const categoryTotals = {};

    expenses.forEach(function (expense) {
        //  修正點 1：先檢查這筆資料有沒有通過「月份篩選」
        if (monthFilter.value && !expense.date.startsWith(monthFilter.value)) {
            return;
        }

        //  修正點 2：再檢查有沒有通過「類型篩選」
        if (filterType.value !== "all" && expense.type !== filterType.value) {
            return;
        }

        //  修正點 3：拿掉「只算支出」的限制，讓收入和支出都能加進來
        // 為了區分，我們可以把收入的分類加上 (收入) 兩個字，例如："薪資(收入)"
        let labelName = expense.category;
        if (expense.type === "income") {
            labelName = expense.category + "(收入)";
        }

        if (!categoryTotals[labelName]) {
            categoryTotals[labelName] = 0;
        }
        categoryTotals[labelName] += Number(expense.amount);
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    //  準備多一點顏色，免得分類太多不夠用
    const myColors = ["#FFB7B2", "#B5E2FA", "#E6C8FF", "#FFE5EC", "#FFDAC1", "#E2F0CB", "#FF9F40", "#4bc0c0"];
    const ctx = document.getElementById("expenseChart");

    if (chart) { chart.destroy(); }
    chart = new Chart(ctx, {
        type: "pie",
        data: {
            labels: labels,
            datasets: [{
                label: "金額統計",
                data: data,
                backgroundColor: myColors,
                borderColor: "#ffffff",
                borderWidth: 2
            }]
        },
        options: { responsive: true }
    });
}

//  統計卡片點擊切換功能
const tabBtns = document.querySelectorAll(".tab-btn");
const summaryCards = document.querySelectorAll(".summary-card");

tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        // 1. 移除所有按鈕的 active 狀態
        tabBtns.forEach(b => b.classList.remove("active"));
        // 2. 幫當前點擊的按鈕加上 active 狀態
        btn.classList.add("active");

        // 3. 移除所有卡片的 show 狀態（全部隱藏）
        summaryCards.forEach(card => card.classList.remove("show"));

        // 4. 根據按鈕的 data-target 屬性，找出對應的卡片並顯示出來
        const targetId = btn.getAttribute("data-target");
        document.getElementById(targetId).classList.add("show");
    });
});

// --- 頁面切換邏輯 ---
const mainPage = document.getElementById("mainPage");
const loginPage = document.getElementById("loginPage");

const goToLoginBtn = document.getElementById("goToLoginBtn");
const backToMainBtn = document.getElementById("backToMainBtn");
const loginForm = document.getElementById("loginForm");

// 1. 點擊「登入」 隱藏主頁，顯示登入頁
goToLoginBtn.addEventListener("click", function () {
    mainPage.style.display = "none";
    loginPage.style.display = "flex"; // CSS 裡是用 flex 置中
});

// 2. 點擊「返回首頁」 隱藏登入頁，顯示主頁
backToMainBtn.addEventListener("click", function () {
    loginPage.style.display = "none";
    mainPage.style.display = "block"; // 恢復原本的主頁顯示
});

// 3. 送出登入表單
loginForm.addEventListener("submit", function (event) {
    event.preventDefault(); // 防止網頁重整

    const username = document.getElementById("username").value;

    alert(`登入成功！歡迎回來，${username}`);

    // 登入成功後，切換回主網頁
    loginPage.style.display = "none";
    mainPage.style.display = "block";

    // 把右上角的登入按鈕換成使用者名字
    goToLoginBtn.innerText = ` ${username}`;
});

// --- 登入、註冊與第三方登入邏輯 ---
const loginBox = document.getElementById("loginBox");
const registerBox = document.getElementById("registerBox");

const toRegisterLink = document.getElementById("toRegisterLink");
const toLoginLink = document.getElementById("toLoginLink");
const registerForm = document.getElementById("registerForm");

const googleLoginBtn = document.getElementById("googleLoginBtn");
const fbLoginBtn = document.getElementById("fbLoginBtn");

// 1. 點擊「立即註冊」  隱藏登入區塊，顯示註冊區塊
toRegisterLink.addEventListener("click", function (e) {
    e.preventDefault(); // 防止超連結重整網頁
    loginBox.style.display = "none";
    registerBox.style.display = "block";
});

// 2. 點擊「返回登入」  隱藏註冊區塊，顯示登入區塊
toLoginLink.addEventListener("click", function (e) {
    e.preventDefault();
    registerBox.style.display = "none";
    loginBox.style.display = "block";
});

// 3. 處理註冊表單送出
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const regUsername = document.getElementById("regUsername").value;
    const regPassword = document.getElementById("regPassword").value;
    const regPasswordConfirm = document.getElementById("regPasswordConfirm").value;

    // 檢查兩次輸入的密碼是否一致
    if (regPassword !== regPasswordConfirm) {
        alert("錯誤：兩次輸入的密碼不一致，請重新檢查！");
        return;
    }

    alert(`註冊成功！已自動為您登入。歡迎使用小資日記，${regUsername}！`);

    // 註冊成功後，初始化畫面並切換回記帳主頁
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("mainPage").style.display = "block";
    registerBox.style.display = "none";
    loginBox.style.display = "block"; // 確保下次進來預設是登入畫面
    registerForm.reset(); // 清空輸入欄位

    // 更新導覽列頭像
    document.getElementById("goToLoginBtn").innerText = ` ${regUsername}`;
});

// 4. 模擬 Google 快速登入
googleLoginBtn.addEventListener("click", function () {
    // 前端模擬：通常這裡會串接 Firebase Auth 或 Google API
    alert("正在連線至 Google 帳戶...");
    const mockGoogleUser = "Google_User";

    alert("Google 授權成功！");
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("mainPage").style.display = "block";
    document.getElementById("goToLoginBtn").innerText = ` ${mockGoogleUser}`;
});

// 5. 模擬 Facebook 快速登入
fbLoginBtn.addEventListener("click", function () {
    alert("正在連線至 Facebook 帳戶...");
    const mockFbUser = "FB_User";

    alert("Facebook 授權成功！");
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("mainPage").style.display = "block";
    document.getElementById("goToLoginBtn").innerText = ` ${mockFbUser}`;
});

//  完美的獨立編輯功能
window.startEdit = function (index) {
    // 1. 從陣列抓出資料 (請確認你的陣列名稱是 expenses 喔！)
    const expense = expenses[index];

    // 2. 把資料塞回最上方的輸入框
    document.getElementById("categoryInput").value = expense.category;
    document.getElementById("amountInput").value = expense.amount;
    document.getElementById("dateInput").value = expense.date;
    document.getElementById("typeInput").value = expense.type;

    // 3. 設定全域變數與按鈕文字
    editIndex = index;
    document.getElementById("addBtn").textContent = "更新資料";

    // 4. 平滑滾動回網頁最頂端
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
};

