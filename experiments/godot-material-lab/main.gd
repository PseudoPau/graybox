extends Node3D
# Same fixture/reducer as public/genesis-lab/model.js; independent GDScript implementation.
var fixture: Dictionary
var state := {"version":1,"world":30,"eye":0,"t":0,"node":5,"progress":0.0,"seq":0,"events":[]}
var camera: Camera3D
var cells: Array[MeshInstance3D] = []
var variant := "a"
var callback: JavaScriptObject
var frame_samples: Array[float] = []
var last_usec := 0

func positions() -> Array:
	var result: Array = []
	var k: float = 1.35-float(state.world)*0.006
	for i in range(fixture.cells.size()):
		var cell: Dictionary = fixture.cells[i]
		var a: float = float(state.t)*0.025*(1+i%3)
		var c := cos(a)
		var sn := sin(a)
		var h: Array = cell.home
		result.append({"id":cell.id,"x":(h[0]*c+h[2]*sn)*k,"y":h[1]*k,"z":(h[2]*c-h[0]*sn)*k,"material":cell.material,"rank":cell.rank})
	return result

func act(kind: String, value: float) -> void:
	match kind:
		"eye", "world": state[kind] = clampf(value,0,100)
		"tick": state.t += int(value)
		"node":
			state.node = int(value)
			if value >= 5: state.progress = (value-5)/2.0
		"travel":
			state.progress = clampf(value,0,1)
			state.node = 5 if value < 0.35 else (6 if value < 0.8 else 7)
		_: return
	state.seq += 1
	state.events.append({"id":state.seq,"tick":state.t,"type":kind,"value":value})
	if state.events.size() > 80: state.events.pop_front()
	if is_instance_valid(camera): refresh()

func _ready() -> void:
	fixture = JSON.parse_string(FileAccess.get_file_as_string("res://fixture.json"))
	if "--audit" in OS.get_cmdline_user_args():
		for action in fixture.actions: act(action.type,float(action.value))
		var result := {"engine":Engine.get_version_info().string,"state":state,"matter":positions()}
		for arg in OS.get_cmdline_user_args():
			if arg.begins_with("--audit-output="):
				var file := FileAccess.open(arg.trim_prefix("--audit-output="),FileAccess.WRITE)
				file.store_string(JSON.stringify(result,"  "))
		print("GRAYBOX_AUDIT "+JSON.stringify(result))
		get_tree().quit()
		return
	if OS.has_feature("web"):
		variant = "b" if str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('variant') || 'a'")) == "b" else "a"
	build_scene()
	if OS.has_feature("web"):
		callback = JavaScriptBridge.create_callback(_bridge_action)
		JavaScriptBridge.get_interface("window").grayboxGodotAction = callback
	refresh()
	last_usec = Time.get_ticks_usec()

func build_scene() -> void:
	var world_environment := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("#12191c")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#c3ccc0")
	env.ambient_light_energy = 0.7
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	world_environment.environment = env
	add_child(world_environment)
	var key := DirectionalLight3D.new()
	key.light_color = Color("#ffe2b1")
	key.light_energy = 2.7
	key.shadow_enabled = true
	key.rotation_degrees = Vector3(-42,-35,0)
	add_child(key)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color("#9fbcc7")
	rim.light_energy = 1.4
	rim.rotation_degrees = Vector3(-25,140,0)
	add_child(rim)
	var materials: Array[StandardMaterial3D] = []
	for i in range(4):
		var material := StandardMaterial3D.new()
		material.albedo_color = Color(["#d9cfb8","#ae7157","#8caa9b","#587985"][i])
		material.roughness = [0.9,0.42,0.22,0.75][i]
		material.metallic = [0.0,0.67,0.08,0.0][i]
		# Material intent is comparable; no claim of pixel-identical rendering.
		if i == 2:
			material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			material.albedo_color.a = 0.68
		materials.append(material)
	for i in range(fixture.cells.size()):
		var mesh := MeshInstance3D.new()
		if variant == "b" and i%3 == 0:
			var shape := SphereMesh.new()
			shape.radius = 0.58
			shape.height = 1.16
			shape.radial_segments = 8
			shape.rings = 4
			mesh.mesh = shape
		else:
			var box := BoxMesh.new()
			box.size = Vector3(0.97,0.97,0.97) if variant == "a" else Vector3(0.24,0.85,0.72)
			mesh.mesh = box
		mesh.material_override = materials[int(fixture.cells[i].material)]
		if variant == "b": mesh.rotation = Vector3(fmod(i*0.73,3),fmod(i*1.3,3),fmod(i*0.21,2))
		add_child(mesh)
		cells.append(mesh)
	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(40,40)
	ground.mesh = plane
	ground.position.y = -4.5
	var ground_material := StandardMaterial3D.new()
	ground_material.albedo_color = Color("#192326")
	ground.material_override = ground_material
	add_child(ground)
	camera = Camera3D.new()
	camera.fov = 38
	camera.near = 0.03
	camera.far = 100
	camera.current = true
	add_child(camera)

func refresh() -> void:
	var points := positions()
	for i in range(points.size()):
		var p: Dictionary = points[i]
		cells[i].position = Vector3(p.x,p.y,p.z)
		cells[i].visible = p.rank >= state.eye
	var k: float = 1.35-float(state.world)*0.006
	var focus := Vector3(2*k,1.5*k,2.5*k+0.48)
	var progress: float = state.progress
	var eased: float = progress*progress*(3-2*progress)
	camera.position = Vector3(10.6,6.4,13.3).lerp(focus+Vector3(0.55,0.28,0.96),eased)
	camera.look_at(Vector3.ZERO.lerp(focus,eased))
	if OS.has_feature("web"):
		var snapshot := {"engine":Engine.get_version_info().string,"variant":variant,"state":state,"matter":points,"camera":[camera.position.x,camera.position.y,camera.position.z],"ready":true}
		JavaScriptBridge.eval("window.__godotMaterialAudit="+JSON.stringify(snapshot))

func _bridge_action(args: Array) -> void:
	if args.size() < 2: return
	var kind := str(args[0])
	if kind == "reset":
		state = {"version":1,"world":30,"eye":0,"t":0,"node":5,"progress":0.0,"seq":0,"events":[]}
		refresh()
	elif kind == "measure": frame_samples.clear()
	else: act(kind,float(args[1]))

func _process(_delta: float) -> void:
	if not is_instance_valid(camera): return
	var now := Time.get_ticks_usec()
	if last_usec > 0: frame_samples.append(float(now-last_usec)/1000.0)
	last_usec = now
	if frame_samples.size() > 2400: frame_samples.pop_front()
	if OS.has_feature("web") and Engine.get_process_frames()%60 == 0:
		JavaScriptBridge.eval("window.__godotFrameSamples="+JSON.stringify(frame_samples))
