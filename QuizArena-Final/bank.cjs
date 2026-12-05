const TOPICS = {
    "html": {
        "name": "HTML & CSS",
        "desc": "Build accessible web pages and style their layout.",
        "lesson": "HTML uses semantic elements to describe document structure. A hyperlink uses an anchor with href; images need meaningful alt text when informative. Forms collect input, and labels associate with controls through matching for and id attributes.\nCSS controls presentation. Selectors identify elements; the cascade resolves competing declarations. The box model includes content, padding, border and margin. Flexbox arranges items along one main axis; Grid defines rows and columns. Responsive layouts use media queries and relative sizes. Keyboard focus and sufficient contrast help accessibility.",
        "code": "<a href=\"/topics\">Topics</a>\n<label for=\"email\">Email</label><input id=\"email\">\n.grid { display: grid; gap: 1rem; }",
        "practice": [
            {
                "q": "Which element creates a hyperlink?",
                "answer": "<a>",
                "options": [
                    "<a>",
                    "<p>",
                    "<div>",
                    "<span>"
                ],
                "explanation": "An anchor with href links to another resource."
            },
            {
                "q": "Which attribute supplies an image text alternative?",
                "answer": "alt",
                "options": [
                    "alt",
                    "src",
                    "title",
                    "href"
                ],
                "explanation": "Alt describes an informative image when it cannot be seen."
            },
            {
                "q": "What connects a label to an input?",
                "answer": "Matching for and id",
                "options": [
                    "Matching for and id",
                    "Matching class names",
                    "Matching styles",
                    "Matching placeholders"
                ],
                "explanation": "The label for value must match the input id."
            },
            {
                "q": "Which CSS property sets text color?",
                "answer": "color",
                "options": [
                    "color",
                    "background-color",
                    "font-style",
                    "text-align"
                ],
                "explanation": "The color property sets foreground text color."
            },
            {
                "q": "Which property adds space inside a border?",
                "answer": "padding",
                "options": [
                    "padding",
                    "margin",
                    "gap",
                    "outline"
                ],
                "explanation": "Padding separates content from its border."
            },
            {
                "q": "Which property spaces grid tracks?",
                "answer": "gap",
                "options": [
                    "gap",
                    "width",
                    "position",
                    "font-size"
                ],
                "explanation": "Gap sets spacing between rows and columns."
            },
            {
                "q": "Which value enables Flexbox?",
                "answer": "display: flex",
                "options": [
                    "display: flex",
                    "position: flex",
                    "float: flex",
                    "align: flex"
                ],
                "explanation": "Display flex creates a flex formatting context."
            },
            {
                "q": "Which selector matches class card?",
                "answer": ".card",
                "options": [
                    ".card",
                    "#card",
                    "card",
                    "@card"
                ],
                "explanation": "A dot introduces a class selector."
            },
            {
                "q": "Which feature adapts CSS to viewport conditions?",
                "answer": "Media queries",
                "options": [
                    "Media queries",
                    "HTML comments",
                    "Cookies",
                    "Form actions"
                ],
                "explanation": "Media queries conditionally apply CSS rules."
            },
            {
                "q": "Which element represents main navigation?",
                "answer": "<nav>",
                "options": [
                    "<nav>",
                    "<aside>",
                    "<footer>",
                    "<span>"
                ],
                "explanation": "Nav identifies a navigation section."
            }
        ],
        "exam": [
            {
                "q": "Which selector targets id menu?",
                "answer": "#menu",
                "options": [
                    "#menu",
                    ".menu",
                    "menu",
                    "*menu"
                ],
                "explanation": "A hash introduces an ID selector."
            },
            {
                "q": "Which property adds space outside the border?",
                "answer": "margin",
                "options": [
                    "margin",
                    "padding",
                    "outline-width",
                    "font-weight"
                ],
                "explanation": "Margin separates the box from surrounding boxes."
            },
            {
                "q": "Which declaration creates a grid container?",
                "answer": "display: grid",
                "options": [
                    "display: grid",
                    "position: grid",
                    "float: grid",
                    "layout: grid"
                ],
                "explanation": "Display grid establishes a grid formatting context."
            },
            {
                "q": "What does box-sizing: border-box include in declared width?",
                "answer": "Content, padding and border",
                "options": [
                    "Content, padding and border",
                    "Only content",
                    "Content and margin",
                    "Border and margin only"
                ],
                "explanation": "Border-box includes padding and border, not margin."
            },
            {
                "q": "Which attribute makes a form input mandatory in browser validation?",
                "answer": "required",
                "options": [
                    "required",
                    "readonly",
                    "disabled",
                    "autocomplete"
                ],
                "explanation": "required prevents ordinary submission of an empty required field."
            },
            {
                "q": "Which element is appropriate for an actionable form control?",
                "answer": "<button>",
                "options": [
                    "<button>",
                    "<article>",
                    "<section>",
                    "<h2>"
                ],
                "explanation": "A button provides built-in interaction semantics."
            },
            {
                "q": "Which CSS unit is relative to the root font size?",
                "answer": "rem",
                "options": [
                    "rem",
                    "px",
                    "vh",
                    "cm"
                ],
                "explanation": "Rem uses the root element font size."
            },
            {
                "q": "Which property controls a flex container main axis direction?",
                "answer": "flex-direction",
                "options": [
                    "flex-direction",
                    "justify-items",
                    "grid-template",
                    "text-direction"
                ],
                "explanation": "Flex-direction chooses row or column orientation."
            },
            {
                "q": "Which pseudo-class matches visible keyboard-style focus?",
                "answer": ":focus-visible",
                "options": [
                    ":focus-visible",
                    ":hover",
                    ":visited",
                    ":checked"
                ],
                "explanation": "Focus-visible helps style focus when indication is appropriate."
            },
            {
                "q": "What does the viewport meta tag help control?",
                "answer": "Mobile viewport scaling",
                "options": [
                    "Mobile viewport scaling",
                    "Server routing",
                    "SQL queries",
                    "Image file encoding"
                ],
                "explanation": "It lets mobile browsers size the layout viewport appropriately."
            }
        ]
    },
    "js": {
        "name": "JavaScript",
        "desc": "Add logic, events and dynamic behavior to web pages.",
        "lesson": "JavaScript runs instructions and manipulates the DOM. Use const for bindings that are not reassigned and let for reassignable variables. Arrays store ordered values and objects store named properties. Strict equality (===) compares without coercion. Functions encapsulate reusable logic. Event listeners respond to actions such as clicks.\nDOM queries select elements and textContent updates plain text. Promises represent asynchronous results; async/await helps express asynchronous workflows. JSON.parse converts JSON text into a JavaScript value, while JSON.stringify serializes supported values. Use try/catch for exceptions and validate inputs.",
        "code": "const button = document.querySelector(\"button\");\nbutton.addEventListener(\"click\", () => {\n  console.log(\"Clicked!\");\n});",
        "practice": [
            {
                "q": "Which keyword declares a reassignable block-scoped variable?",
                "answer": "let",
                "options": [
                    "let",
                    "const",
                    "class",
                    "import"
                ],
                "explanation": "Let allows reassignment within its scope."
            },
            {
                "q": "Which operator tests strict equality?",
                "answer": "===",
                "options": [
                    "===",
                    "=",
                    "==",
                    "!="
                ],
                "explanation": "Strict equality does not coerce types."
            },
            {
                "q": "Which method selects the first matching DOM element?",
                "answer": "querySelector",
                "options": [
                    "querySelector",
                    "querySelectorAll",
                    "getElementsByTagName",
                    "createElement"
                ],
                "explanation": "QuerySelector returns the first match or null."
            },
            {
                "q": "Which method registers a click handler?",
                "answer": "addEventListener",
                "options": [
                    "addEventListener",
                    "appendChild",
                    "JSON.parse",
                    "setAttribute"
                ],
                "explanation": "AddEventListener registers a callback for events."
            },
            {
                "q": "Which method appends an array item?",
                "answer": "push",
                "options": [
                    "push",
                    "pop",
                    "shift",
                    "slice"
                ],
                "explanation": "Push adds values at the end."
            },
            {
                "q": "What converts JSON text to a JavaScript value?",
                "answer": "JSON.parse",
                "options": [
                    "JSON.parse",
                    "JSON.stringify",
                    "String.trim",
                    "Array.join"
                ],
                "explanation": "JSON.parse interprets valid JSON text."
            },
            {
                "q": "What does a Promise represent?",
                "answer": "An eventual asynchronous result",
                "options": [
                    "An eventual asynchronous result",
                    "A CSS selector",
                    "A DOM attribute",
                    "A database table"
                ],
                "explanation": "Promises settle as fulfilled or rejected."
            },
            {
                "q": "Which property safely inserts plain text into an element?",
                "answer": "textContent",
                "options": [
                    "textContent",
                    "innerHTML",
                    "outerHTML",
                    "style"
                ],
                "explanation": "TextContent does not interpret text as HTML."
            },
            {
                "q": "What is the first array index?",
                "answer": "0",
                "options": [
                    "0",
                    "1",
                    "-1",
                    "2"
                ],
                "explanation": "JavaScript arrays are zero-indexed."
            },
            {
                "q": "Which construct catches thrown exceptions?",
                "answer": "try/catch",
                "options": [
                    "try/catch",
                    "if/else",
                    "for/of",
                    "switch/case"
                ],
                "explanation": "Catch handles exceptions thrown in the try block."
            }
        ],
        "exam": [
            {
                "q": "What does typeof 42 return?",
                "answer": "number",
                "options": [
                    "number",
                    "string",
                    "integer",
                    "object"
                ],
                "explanation": "JavaScript represents ordinary numeric literals as number."
            },
            {
                "q": "Which method creates an array by transforming each element?",
                "answer": "map",
                "options": [
                    "map",
                    "filter",
                    "find",
                    "includes"
                ],
                "explanation": "Map calls a function for each element and returns a new array."
            },
            {
                "q": "Which method keeps elements satisfying a predicate?",
                "answer": "filter",
                "options": [
                    "filter",
                    "map",
                    "push",
                    "sort"
                ],
                "explanation": "Filter builds a new array of matching elements."
            },
            {
                "q": "What does JSON.stringify do?",
                "answer": "Serializes a value into JSON text",
                "options": [
                    "Serializes a value into JSON text",
                    "Parses JSON text",
                    "Creates a DOM element",
                    "Registers an event"
                ],
                "explanation": "Stringify converts supported JavaScript data into JSON text."
            },
            {
                "q": "Which keyword pauses an async function until a promise settles?",
                "answer": "await",
                "options": [
                    "await",
                    "yield",
                    "return",
                    "break"
                ],
                "explanation": "Await suspends the async function until settlement."
            },
            {
                "q": "What does event.preventDefault() do?",
                "answer": "Cancels a cancelable default action",
                "options": [
                    "Cancels a cancelable default action",
                    "Removes the event listener",
                    "Stops all scripts",
                    "Deletes the target"
                ],
                "explanation": "It prevents a cancelable browser default action."
            },
            {
                "q": "Which expression reads property name from object user?",
                "answer": "user.name",
                "options": [
                    "user.name",
                    "user->name",
                    "user::name",
                    "user/name"
                ],
                "explanation": "Dot notation accesses named object properties."
            },
            {
                "q": "What does Boolean(0) return?",
                "answer": "false",
                "options": [
                    "false",
                    "true",
                    "null",
                    "undefined"
                ],
                "explanation": "Zero is a falsy value."
            },
            {
                "q": "Which method checks whether an array contains a value?",
                "answer": "includes",
                "options": [
                    "includes",
                    "join",
                    "reverse",
                    "concat"
                ],
                "explanation": "Includes returns a boolean indicating membership."
            },
            {
                "q": "What does const prevent?",
                "answer": "Reassigning the binding",
                "options": [
                    "Reassigning the binding",
                    "Mutating every object property",
                    "Calling functions",
                    "Reading the variable"
                ],
                "explanation": "Const fixes the binding, not necessarily the referenced object."
            }
        ]
    },
    "http": {
        "name": "HTTP & APIs",
        "desc": "Understand client-server requests, responses and web services.",
        "lesson": "HTTP is a request-response protocol. A client sends a method, target, headers and sometimes a body; a server returns a status, headers and optionally a body. GET retrieves resources, POST commonly submits data, PUT replaces a resource representation, PATCH applies partial changes and DELETE requests removal. Status codes describe outcomes: 200 success, 201 created, 400 bad request, 401 authentication required, 403 forbidden, 404 not found and 500 internal server error.\nREST-style APIs expose resources through URLs and HTTP methods. JSON is a common data format. HTTPS uses TLS to protect traffic in transit. Content-Type describes a message body; Accept expresses desired response formats. DNS resolves hostnames. CORS governs browser access to cross-origin responses.",
        "code": "GET /api/questions HTTP/1.1\nAccept: application/json\n\nHTTP/1.1 200 OK\nContent-Type: application/json",
        "practice": [
            {
                "q": "Which HTTP method retrieves a resource?",
                "answer": "GET",
                "options": [
                    "GET",
                    "POST",
                    "PATCH",
                    "DELETE"
                ],
                "explanation": "GET requests a representation without intended resource mutation."
            },
            {
                "q": "Which status means OK?",
                "answer": "200",
                "options": [
                    "200",
                    "404",
                    "500",
                    "401"
                ],
                "explanation": "200 indicates a successful request."
            },
            {
                "q": "Which status means not found?",
                "answer": "404",
                "options": [
                    "404",
                    "201",
                    "403",
                    "500"
                ],
                "explanation": "404 indicates the requested resource was not found."
            },
            {
                "q": "Which format is common for REST API data?",
                "answer": "JSON",
                "options": [
                    "JSON",
                    "JPEG",
                    "MP3",
                    "EXE"
                ],
                "explanation": "JSON is a structured text data format."
            },
            {
                "q": "What protects HTTPS traffic in transit?",
                "answer": "TLS",
                "options": [
                    "TLS",
                    "DNS",
                    "HTML",
                    "SQL"
                ],
                "explanation": "TLS provides encrypted and authenticated transport."
            },
            {
                "q": "Which header describes the body media type?",
                "answer": "Content-Type",
                "options": [
                    "Content-Type",
                    "Accept",
                    "Host",
                    "Referer"
                ],
                "explanation": "Content-Type identifies the representation format."
            },
            {
                "q": "Which method commonly submits data to create resources?",
                "answer": "POST",
                "options": [
                    "POST",
                    "GET",
                    "HEAD",
                    "OPTIONS"
                ],
                "explanation": "POST commonly submits data for processing or creation."
            },
            {
                "q": "What resolves hostnames to IP addresses?",
                "answer": "DNS",
                "options": [
                    "DNS",
                    "CSS",
                    "HTTP status codes",
                    "JSON"
                ],
                "explanation": "DNS provides hostname resolution."
            },
            {
                "q": "Which status indicates internal server error?",
                "answer": "500",
                "options": [
                    "500",
                    "200",
                    "301",
                    "404"
                ],
                "explanation": "500 reports an unexpected server failure."
            },
            {
                "q": "What does an API provide?",
                "answer": "An interface for software interaction",
                "options": [
                    "An interface for software interaction",
                    "A monitor resolution",
                    "A CSS color",
                    "A database password"
                ],
                "explanation": "APIs define how software components communicate."
            }
        ],
        "exam": [
            {
                "q": "Which status commonly indicates a resource was created?",
                "answer": "201",
                "options": [
                    "201",
                    "204",
                    "301",
                    "401"
                ],
                "explanation": "201 indicates successful creation."
            },
            {
                "q": "Which method is typically used for partial updates?",
                "answer": "PATCH",
                "options": [
                    "PATCH",
                    "GET",
                    "HEAD",
                    "OPTIONS"
                ],
                "explanation": "PATCH applies partial modifications."
            },
            {
                "q": "Which status indicates authentication is required or invalid?",
                "answer": "401",
                "options": [
                    "401",
                    "403",
                    "404",
                    "200"
                ],
                "explanation": "401 means valid authentication credentials are required."
            },
            {
                "q": "Which status indicates the server refuses authorization?",
                "answer": "403",
                "options": [
                    "403",
                    "201",
                    "302",
                    "500"
                ],
                "explanation": "403 means the server understands but refuses the request."
            },
            {
                "q": "Which request header expresses desired response formats?",
                "answer": "Accept",
                "options": [
                    "Accept",
                    "Content-Length",
                    "Location",
                    "Set-Cookie"
                ],
                "explanation": "Accept advertises media types the client can handle."
            },
            {
                "q": "What does CORS primarily govern?",
                "answer": "Browser cross-origin response access",
                "options": [
                    "Browser cross-origin response access",
                    "Database indexing",
                    "Password hashing",
                    "CSS specificity"
                ],
                "explanation": "CORS uses response headers to control cross-origin sharing in browsers."
            },
            {
                "q": "Which HTTP method requests headers without the response body?",
                "answer": "HEAD",
                "options": [
                    "HEAD",
                    "POST",
                    "PATCH",
                    "DELETE"
                ],
                "explanation": "HEAD has GET-like semantics but no response content."
            },
            {
                "q": "Which method is idempotent by defined HTTP semantics?",
                "answer": "PUT",
                "options": [
                    "PUT",
                    "POST",
                    "CONNECT",
                    "None of these"
                ],
                "explanation": "Repeating a PUT has the same intended resource effect."
            },
            {
                "q": "Which status indicates a malformed or invalid client request?",
                "answer": "400",
                "options": [
                    "400",
                    "500",
                    "201",
                    "304"
                ],
                "explanation": "400 describes a client-side request problem."
            },
            {
                "q": "What is HTTP statelessness?",
                "answer": "Requests do not inherently retain prior request state",
                "options": [
                    "Requests do not inherently retain prior request state",
                    "Servers cannot store data",
                    "Clients cannot use cookies",
                    "HTTP cannot use TLS"
                ],
                "explanation": "Applications add state through mechanisms such as cookies or tokens."
            }
        ]
    },
    "node": {
        "name": "Node.js",
        "desc": "Build server-side JavaScript services and request handlers.",
        "lesson": "Node.js is a JavaScript runtime outside the browser. It provides modules for files, networking and HTTP. npm manages packages and package.json describes a project and its dependencies. Express is a framework that simplifies routing and middleware.\nA route maps an HTTP method and path to a handler. Middleware can parse request bodies, log requests or check authentication before handing control to the next function. Asynchronous I/O lets the event loop handle other work while operations are pending. Environment variables hold deployment configuration; do not commit secrets. Validate input on the server and return appropriate status codes. Use parameterized queries for database access.",
        "code": "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\napp.get(\"/api/health\", (req, res) => res.json({ok:true}));\napp.listen(3000);",
        "practice": [
            {
                "q": "What is Node.js?",
                "answer": "A JavaScript runtime",
                "options": [
                    "A JavaScript runtime",
                    "A CSS framework",
                    "A database engine",
                    "A web browser"
                ],
                "explanation": "Node runs JavaScript outside browsers."
            },
            {
                "q": "Which tool commonly installs Node packages?",
                "answer": "npm",
                "options": [
                    "npm",
                    "git",
                    "curl",
                    "sql"
                ],
                "explanation": "npm manages JavaScript packages."
            },
            {
                "q": "Which file describes project dependencies?",
                "answer": "package.json",
                "options": [
                    "package.json",
                    "index.css",
                    "robots.txt",
                    "favicon.ico"
                ],
                "explanation": "Package.json contains dependency and script metadata."
            },
            {
                "q": "What is Express?",
                "answer": "A web framework for Node.js",
                "options": [
                    "A web framework for Node.js",
                    "A SQL dialect",
                    "A CSS selector",
                    "A browser engine"
                ],
                "explanation": "Express simplifies HTTP routing and middleware."
            },
            {
                "q": "Which Express method registers a GET route?",
                "answer": "app.get",
                "options": [
                    "app.get",
                    "app.post",
                    "app.delete",
                    "app.patch"
                ],
                "explanation": "App.get maps GET requests to a handler."
            },
            {
                "q": "Which Express middleware parses JSON request bodies?",
                "answer": "express.json()",
                "options": [
                    "express.json()",
                    "express.static()",
                    "app.listen()",
                    "res.send()"
                ],
                "explanation": "Express.json parses matching JSON bodies."
            },
            {
                "q": "Which object represents the incoming Express request?",
                "answer": "req",
                "options": [
                    "req",
                    "res",
                    "app",
                    "npm"
                ],
                "explanation": "Req contains incoming request information."
            },
            {
                "q": "Which method sends a JSON Express response?",
                "answer": "res.json()",
                "options": [
                    "res.json()",
                    "req.json()",
                    "app.listen()",
                    "next()"
                ],
                "explanation": "Res.json serializes and sends a JSON response."
            },
            {
                "q": "What should hold deployment secrets outside source code?",
                "answer": "Environment variables or a secret manager",
                "options": [
                    "Environment variables or a secret manager",
                    "Public CSS files",
                    "HTML comments",
                    "Public Git history"
                ],
                "explanation": "Secrets should be managed separately from committed code."
            },
            {
                "q": "Which method starts an Express server listening?",
                "answer": "app.listen()",
                "options": [
                    "app.listen()",
                    "app.get()",
                    "res.status()",
                    "req.params()"
                ],
                "explanation": "Listen binds the server to a port."
            }
        ],
        "exam": [
            {
                "q": "What does next() do in ordinary Express middleware?",
                "answer": "Passes control to subsequent middleware",
                "options": [
                    "Passes control to subsequent middleware",
                    "Restarts Node",
                    "Closes the database",
                    "Deletes a route"
                ],
                "explanation": "Next advances processing through the middleware chain."
            },
            {
                "q": "Where are named route parameters available in Express?",
                "answer": "req.params",
                "options": [
                    "req.params",
                    "res.body",
                    "app.port",
                    "process.argv"
                ],
                "explanation": "Req.params stores matched named route values."
            },
            {
                "q": "Where are URL query parameters typically available?",
                "answer": "req.query",
                "options": [
                    "req.query",
                    "req.params",
                    "res.headers",
                    "app.locals"
                ],
                "explanation": "Req.query represents parsed query string values."
            },
            {
                "q": "Which built-in Node module provides file operations?",
                "answer": "fs",
                "options": [
                    "fs",
                    "http",
                    "path",
                    "url"
                ],
                "explanation": "Fs provides file system operations."
            },
            {
                "q": "Which built-in module creates HTTP servers?",
                "answer": "http",
                "options": [
                    "http",
                    "fs",
                    "crypto",
                    "os"
                ],
                "explanation": "The http module provides HTTP server APIs."
            },
            {
                "q": "Why use asynchronous I/O?",
                "answer": "Allow other work while I/O is pending",
                "options": [
                    "Allow other work while I/O is pending",
                    "Guarantee every operation is instant",
                    "Eliminate all errors",
                    "Disable the event loop"
                ],
                "explanation": "Async I/O avoids waiting synchronously for completion."
            },
            {
                "q": "Which Express expression returns HTTP 404 with JSON?",
                "answer": "res.status(404).json({error:\"Not found\"})",
                "options": [
                    "res.status(404).json({error:\"Not found\"})",
                    "req.status(404)",
                    "app.listen(404)",
                    "next(200)"
                ],
                "explanation": "Status sets the response code before JSON is sent."
            },
            {
                "q": "Where must untrusted input be validated?",
                "answer": "On the server",
                "options": [
                    "On the server",
                    "Only in CSS",
                    "Only in the browser",
                    "Only in documentation"
                ],
                "explanation": "Server validation cannot be bypassed merely by changing client code."
            },
            {
                "q": "What does package-lock.json record?",
                "answer": "Resolved dependency versions",
                "options": [
                    "Resolved dependency versions",
                    "HTTP request logs",
                    "User passwords",
                    "CSS rules"
                ],
                "explanation": "The lockfile records the resolved dependency tree for reproducible installs."
            },
            {
                "q": "What does process.env provide?",
                "answer": "Environment variables",
                "options": [
                    "Environment variables",
                    "DOM elements",
                    "SQL rows",
                    "Browser cookies"
                ],
                "explanation": "Process.env exposes the process environment."
            }
        ]
    },
    "db": {
        "name": "Databases",
        "desc": "Store, retrieve and protect structured application data.",
        "lesson": "A relational database organizes data in tables of rows and columns. Primary keys uniquely identify rows, and foreign keys reference related records. SQL retrieves and modifies data: SELECT reads, INSERT adds, UPDATE changes and DELETE removes rows. WHERE filters rows; ORDER BY sorts; GROUP BY groups rows for aggregates; JOIN combines related tables.\nConstraints protect data integrity. Normalization reduces redundant data and update anomalies. Indexes can speed searches but consume storage and add write overhead. Transactions group changes into an atomic unit; COMMIT saves and ROLLBACK cancels uncommitted work. Parameterized queries separate SQL code from values to prevent SQL injection. Store password hashes rather than plaintext passwords.",
        "code": "SELECT topic, COUNT(*) AS attempts\nFROM results\nWHERE score >= 70\nGROUP BY topic;",
        "practice": [
            {
                "q": "Which SQL statement retrieves rows?",
                "answer": "SELECT",
                "options": [
                    "SELECT",
                    "INSERT",
                    "UPDATE",
                    "DELETE"
                ],
                "explanation": "SELECT queries data without intended row changes."
            },
            {
                "q": "Which key uniquely identifies a table row?",
                "answer": "Primary key",
                "options": [
                    "Primary key",
                    "Foreign key",
                    "Sort key only",
                    "Duplicate key"
                ],
                "explanation": "Primary key values uniquely identify records."
            },
            {
                "q": "Which clause filters rows?",
                "answer": "WHERE",
                "options": [
                    "WHERE",
                    "ORDER BY",
                    "GROUP BY",
                    "SELECT"
                ],
                "explanation": "WHERE applies row-level conditions."
            },
            {
                "q": "Which statement adds rows?",
                "answer": "INSERT",
                "options": [
                    "INSERT",
                    "SELECT",
                    "DROP",
                    "ALTER"
                ],
                "explanation": "INSERT adds records to a table."
            },
            {
                "q": "Which statement changes existing rows?",
                "answer": "UPDATE",
                "options": [
                    "UPDATE",
                    "SELECT",
                    "CREATE",
                    "GRANT"
                ],
                "explanation": "UPDATE modifies existing records."
            },
            {
                "q": "What relates a row to a key in another table?",
                "answer": "Foreign key",
                "options": [
                    "Foreign key",
                    "CSS class",
                    "HTTP header",
                    "File extension"
                ],
                "explanation": "Foreign keys reference related key values."
            },
            {
                "q": "Which clause sorts results?",
                "answer": "ORDER BY",
                "options": [
                    "ORDER BY",
                    "WHERE",
                    "HAVING",
                    "VALUES"
                ],
                "explanation": "ORDER BY controls output ordering."
            },
            {
                "q": "Which function counts rows when used as COUNT(*)?",
                "answer": "COUNT(*)",
                "options": [
                    "COUNT(*)",
                    "SUM(*)",
                    "AVG(*)",
                    "MAX(*)"
                ],
                "explanation": "COUNT(*) returns the number of rows."
            },
            {
                "q": "What helps prevent SQL injection?",
                "answer": "Parameterized queries",
                "options": [
                    "Parameterized queries",
                    "Concatenating raw input",
                    "Hiding the submit button",
                    "Changing font colors"
                ],
                "explanation": "Parameters keep data separate from SQL syntax."
            },
            {
                "q": "Which statement removes selected rows?",
                "answer": "DELETE",
                "options": [
                    "DELETE",
                    "DROP DATABASE",
                    "CREATE TABLE",
                    "SELECT"
                ],
                "explanation": "DELETE removes rows matching a condition."
            }
        ],
        "exam": [
            {
                "q": "Which SQL operation combines related table rows?",
                "answer": "JOIN",
                "options": [
                    "JOIN",
                    "ORDER BY",
                    "INSERT",
                    "TRUNCATE"
                ],
                "explanation": "Join combines rows according to a relationship condition."
            },
            {
                "q": "Which clause groups rows for aggregate calculations?",
                "answer": "GROUP BY",
                "options": [
                    "GROUP BY",
                    "ORDER BY",
                    "LIMIT",
                    "VALUES"
                ],
                "explanation": "Group by forms groups for aggregation."
            },
            {
                "q": "Which clause filters grouped aggregate results?",
                "answer": "HAVING",
                "options": [
                    "HAVING",
                    "WHERE",
                    "FROM",
                    "DISTINCT"
                ],
                "explanation": "Having filters groups after grouping."
            },
            {
                "q": "What is a common purpose of an index?",
                "answer": "Speed up suitable queries",
                "options": [
                    "Speed up suitable queries",
                    "Encrypt every row",
                    "Replace all constraints",
                    "Remove all duplicates"
                ],
                "explanation": "Indexes provide efficient access paths for queries."
            },
            {
                "q": "Which command saves a transaction?",
                "answer": "COMMIT",
                "options": [
                    "COMMIT",
                    "ROLLBACK",
                    "SELECT",
                    "DESCRIBE"
                ],
                "explanation": "Commit makes transaction changes permanent according to database guarantees."
            },
            {
                "q": "Which command cancels uncommitted transaction changes?",
                "answer": "ROLLBACK",
                "options": [
                    "ROLLBACK",
                    "COMMIT",
                    "GRANT",
                    "CREATE"
                ],
                "explanation": "Rollback undoes uncommitted changes."
            },
            {
                "q": "What does normalization primarily reduce?",
                "answer": "Unnecessary redundancy and anomalies",
                "options": [
                    "Unnecessary redundancy and anomalies",
                    "All query latency",
                    "Network encryption",
                    "Every database constraint"
                ],
                "explanation": "Normalization organizes related data to reduce redundancy and anomalies."
            },
            {
                "q": "Which constraint prevents missing values in a column?",
                "answer": "NOT NULL",
                "options": [
                    "NOT NULL",
                    "DEFAULT",
                    "ORDER BY",
                    "INDEX"
                ],
                "explanation": "Not null requires a non-null value."
            },
            {
                "q": "How should passwords normally be stored?",
                "answer": "Salted password hashes",
                "options": [
                    "Salted password hashes",
                    "Plain text",
                    "Reversible CSS encoding",
                    "Public JSON"
                ],
                "explanation": "Password hashing with a suitable algorithm and salt protects stored credentials."
            },
            {
                "q": "What does atomicity mean for a transaction?",
                "answer": "All its operations succeed together or none take effect",
                "options": [
                    "All its operations succeed together or none take effect",
                    "Every query runs instantly",
                    "Only one table can exist",
                    "Rows are always sorted"
                ],
                "explanation": "Atomicity prevents partial transaction effects."
            }
        ]
    }
};
module.exports = TOPICS;
