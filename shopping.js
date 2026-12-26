function openNav(){
    document.getElementById("mySidenav").style.width="250px";
}
function closeNav(){
    document.getElementById("mySidenav").style.width="0";
}
const bag=[];
let total=0;
let count = 0;
function addCard(product) {
    const box=document.querySelector('[data-category="'+product.category+'"]')
    //Use querySelector when you want to find an element on your page using a CSS selector
    const card=document.createElement("article")
    //makes a new HTML element, and const card = stores it so you can use it later. It's the same as writing this:
    //<article></article>
    card.className = "product";
    //This gives the element the class product
    let badge = "";
    let oldPrice = "";
    if (product.old_price) {
        const percent = Math.round((1 - product.price / product.old_price) * 100);
        badge = '<span class="badge">-' + percent + '%</span>';
        oldPrice = '<del>' + product.old_price + ' DT</del>';
    }
    card.innerHTML =
    badge +
    '<img src="' + product.image + '">' +
    '<h3>' + product.name + '</h3>' +
    '<p class="price">' + oldPrice + '<strong>' + product.price + ' DT</strong></p>' +
    '<button class="fa-solid fa-bag-shopping add-to-bag">ADD TO BAG</button>';
    box.appendChild(card);   // put the card on the page
    card.querySelector("button").onclick = function () {
        if (bag.includes(product)) {
            product.quantity += 1;
        } else {
            product.quantity = 1;
            bag.push(product);
        }
        total += product.price;
        count += 1;
        showBag();
    };
};
function showBag() {
    const list = document.getElementById("bagList");
    list.innerHTML = "";
    bag.forEach(function (item, position) {   // position added
        list.innerHTML +=
            '<li><img src="' + item.image + '">' +
            '<div><b>' + item.name + '</b>' +
            '<p>' + item.price + ' DT</p>' +
            'Quantity: ' + item.quantity + '<br>' +   // no </div></li> here
            '<button onclick="removeItem(' + position + ')">REMOVE</button></div></li>';
    });
    document.getElementById("bagCount").textContent = count;
    document.getElementById("bagTotal").textContent = total;
}
function removeItem(position) {
    const item = bag[position];    // which product
    item.quantity -= 1;            // one less
    total -= item.price;           // subtract its price
    count -= 1;
    if (item.quantity === 0) {
        bag.splice(position, 1);   //// at position 1, delete 1 item
    }
    showBag();                     // update the screen
}
const db = supabase.createClient("https://mjadinxkqjbbqehnmxgy.supabase.co", "sb_publishable_eaP19M_7CU4Jv575qrW3Ow_q6Aap6E5");
document.getElementById("orderForm").onsubmit = async function (event) {
    event.preventDefault();
    if (bag.length === 0) return alert("Your bag is empty");
    const sendButton = document.querySelector("#orderForm button");
    sendButton.disabled = true;

    let discount = 0;
    const { data: { session } } = await db.auth.getSession();
    if (session) {
        const { count: previous } = await db.from("orders")
            .select("id", { count: "exact", head: true })
            .eq("user_id", session.user.id);
        if (previous === 0) discount = Math.round(total * 5) / 100;   // 5% of the whole order
    }
    const finalTotal = Number((total - discount).toFixed(2));

    let items = bag.map(i => i.quantity + " x " + i.name).join(", ");
    if (discount) items += " (5% off the first order)";

    const { error } = await db.from("orders").insert({
        name: document.getElementById("customerName").value,
        phone: document.getElementById("customerPhone").value,
        address: document.getElementById("customerAddress").value,
        items: items,
        total: finalTotal
    });
    sendButton.disabled = false;
    if (error) return alert("Order not sent, try again");

    bag.length = 0;
    total = 0;
    count = 0;
    showBag();
    this.reset();
    this.hidden = true;
    document.getElementById("checkout").hidden = false;
    document.getElementById("bag").hidden = true;
    alert("Order sent! Total: " + finalTotal + " DT" + (discount ? " (you saved " + discount + " DT)" : ""));
};
//products.forEach(   function (product) { ... }   );
// Click on the bag icon: show or hide the bag
document.getElementById("bagbutton").onclick=function(){document.getElementById("bag").hidden = false;};   // show;
document.getElementById("closebag").onclick=function(){document.getElementById("bag").hidden = true;}; //hide
//It stores the form, so we can reuse it.
const loginPanel = document.getElementById("loginPanel");
// It asks Supabase for a session, which means "is someone already logged in?". If yes, it opens the orders page. If no, it shows the login screen.
document.getElementById("userButton").onclick = async function () {
    const { data: { session } } = await db.auth.getSession();
    if (session) window.location.href = "admin.html";   // already logged in
    else loginPanel.hidden = false;
};
/*It hides the login screen. If the bag has items, it reminds the customer to press SEND ORDER. If the bag is empty, it opens her orders.*/
function afterLogin() {
    loginPanel.hidden = true;
    if (bag.length > 0) alert("Now press CHECKOUT");
    else window.location.href = "admin.html";
};
/*reportValidity() checks the fields, for example that the email looks right. If not, it shows a message and return stops.
.value reads what was typed.
db.auth[action] chooses the Supabase function by its name. With "signUp", it's the same as db.auth.signUp.*/
async function connect(action) {
    if (!loginPanel.reportValidity()) return;   // check the fields
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const { error } = await db.auth[action]({ email, password });
    if (error) alert(error.message);
    else afterLogin();
};
//event.preventDefault() stops the form from reloading the page.
loginPanel.onsubmit = function (event) {
    event.preventDefault();
    connect("signInWithPassword");
};
document.getElementById("signupButton").onclick = function () {
    connect("signUp");
};
document.getElementById("checkout").onclick = async function () {
    if (bag.length === 0) return alert("Your bag is empty");
    const { data: { session } } = await db.auth.getSession();
    if (session && session.user.email === "khadijaabid.edu@gmail.com") {
        return alert("The admin account can't order");
    }
    document.getElementById("orderForm").hidden = false;
    document.getElementById("checkout").hidden = true;
};
document.getElementById("closeLogin").onclick = function () {
document.getElementById("loginPanel").hidden = true;
};
async function loadProducts() {
    const { data, error } = await db.from("products").select("*").eq("removed", false).order("id");;
    if (error) return console.log(error.message);
    data.forEach(addCard);
}
loadProducts();
window.addEventListener("scroll", function () {
    const header = document.querySelector("header.navbar");
    header.classList.toggle("scrolled", window.scrollY > 50);
});